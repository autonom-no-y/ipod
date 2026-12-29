param(
    [Parameter(Mandatory = $true)]
    [string]$ReleasesUrl,
    [string]$OutputPath = "artist_discography.json",
    [string]$ArtistOverride,
    [switch]$IncludeFeatured
)

function ConvertTo-Slug([string]$Value) {
    (($Value -replace '[^a-zA-Z0-9]+', '-').Trim('-')).ToLowerInvariant()
}

function ConvertTo-Name([string]$Value) {
    $text = $Value -replace '[-_]+', ' '
    $text = $text -replace '\s+', ' '
    $text = $text.Trim().ToLowerInvariant()
    [System.Globalization.CultureInfo]::InvariantCulture.TextInfo.ToTitleCase($text)
}

function Normalize-Name([string]$Value) {
    ($Value -replace '[^a-zA-Z0-9]', '').ToLowerInvariant()
}

function Get-Handle([string]$Url) {
    if ($Url -match '@([^/?#]+)') {
        return $Matches[1]
    }
    return ""
}

function Get-ArtistName(
    [string]$Override,
    [string]$Handle,
    [string]$ChannelName,
    [string]$ChannelTitle
) {
    if ($Override) {
        return $Override.Trim()
    }

    $handleName = ConvertTo-Name $Handle
    $normalizedHandle = Normalize-Name $handleName
    $channelCandidates = @($ChannelName, $ChannelTitle) | Where-Object { $_ }

    foreach ($candidate in $channelCandidates) {
        $normalizedCandidate = Normalize-Name $candidate
        if ($normalizedCandidate -eq $normalizedHandle) {
            return $handleName
        }
        if ($normalizedCandidate.StartsWith($normalizedHandle)) {
            $suffix = $normalizedCandidate.Substring($normalizedHandle.Length)
            if ($suffix -in @("music", "official", "vevo", "records", "tv")) {
                return $handleName
            }
        }
    }

    if ($ChannelName) {
        return $ChannelName.Trim()
    }
    if ($ChannelTitle) {
        return ($ChannelTitle -replace '\s+-\s+Releases$', '').Trim()
    }
    if ($handleName) {
        return $handleName
    }
    throw "Could not derive an artist name. Use -ArtistOverride."
}

$channelRaw = yt-dlp --flat-playlist -J $ReleasesUrl | ConvertFrom-Json
$handle = Get-Handle $ReleasesUrl
$channelId = $channelRaw.channel_id
$channelName = $channelRaw.channel
$channelTitle = $channelRaw.title
$artist = Get-ArtistName $ArtistOverride $handle $channelName $channelTitle
$slug = ConvertTo-Slug $artist

if (-not $channelId -and -not $IncludeFeatured) {
    throw "Could not identify the Releases channel ID. Use -IncludeFeatured or a channel URL with stable channel metadata."
}

$albumUrls = @(yt-dlp --flat-playlist --print url $ReleasesUrl)
$discography = @()
$skippedFeatured = @()

foreach ($albumUrl in $albumUrls) {
    $albumRaw = yt-dlp --flat-playlist -J $albumUrl | ConvertFrom-Json
    $trackEntries = @($albumRaw.entries)
    $ownershipIds = @($trackEntries | ForEach-Object { $_.channel_id } | Where-Object { $_ })
    $channelMatch = @($ownershipIds | Where-Object { $_ -eq $channelId }).Count -gt 0
    $releaseKind = if ($channelMatch) { "primary" } else { "featured" }
    $featuredNames = if ($releaseKind -eq "featured") {
        @(
            $trackEntries |
            ForEach-Object { $_.channel } |
            Where-Object { $_ } |
            Sort-Object -Unique
        )
    } else {
        @()
    }

    if (-not $IncludeFeatured -and -not $channelMatch) {
        $skippedFeatured += $albumRaw.title
        continue
    }

    $discography += [PSCustomObject]@{
        album_title = $albumRaw.title
        album_id = $albumRaw.id
        cover_url = $albumRaw.thumbnail
        release_kind = $releaseKind
        featured_artists = @($featuredNames)
        tracks = @($trackEntries | ForEach-Object {
            [PSCustomObject]@{
                track_number = $_.playlist_index
                title = $_.title
                youtube_id = $_.id
                url = $_.url
                duration_sec = $_.duration
            }
        })
    }
}

if ($discography.Count -eq 0) {
    throw "No albums matched the channel. Use -IncludeFeatured to include collaboration or featured releases."
}

[PSCustomObject]@{
    artist = $artist
    slug = $slug
    updated_at = (Get-Date -Format 'yyyy-MM-dd')
    albums = @($discography)
} | ConvertTo-Json -Depth 6 | Set-Content -Path $OutputPath -Encoding UTF8

if ($skippedFeatured.Count -gt 0) {
    Write-Host "Skipped $($skippedFeatured.Count) featured/collaboration release(s):"
    $skippedFeatured | ForEach-Object { Write-Host "  - $_" }
    Write-Host "Use -IncludeFeatured to include them."
}
