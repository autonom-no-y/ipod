param(
    [Parameter(Mandatory = $true)]
    [string]$ReleasesUrl,
    [string]$OutputPath = "artist_discography.json"
)

$albumUrls = yt-dlp --flat-playlist --print url $ReleasesUrl
$discography = foreach ($albumUrl in $albumUrls) {
    $albumRaw = yt-dlp --flat-playlist -J $albumUrl | ConvertFrom-Json
    [PSCustomObject]@{
        album_title = $albumRaw.title
        album_id = $albumRaw.id
        artist = $albumRaw.uploader
        tracks = @($albumRaw.entries | ForEach-Object {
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

[PSCustomObject]@{
    cartridge_title = "Generated discography"
    artist = $discography[0].artist
    albums = @($discography)
} | ConvertTo-Json -Depth 6 | Set-Content -Path $OutputPath -Encoding UTF8
