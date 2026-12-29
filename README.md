# Infinite iPod

Phone-first PWA prototype with a visible YouTube-nocookie embed and direct-audio fallbacks.

## Run

```powershell
npm install
npm run dev
```

Open the shown URL on your phone. For PWA install and service-worker testing, use a secure HTTPS host or localhost.

## Artist JSON cartridge

```json
{
  "artist": "Artist",
  "slug": "artist",
  "updated_at": "2026-12-28",
  "albums": [
    {
      "album_title": "Album",
      "album_id": "OLAK5uy_...",
      "cover_url": "https://...",
      "tracks": [
        {
          "track_number": 1,
          "title": "Track",
          "youtube_id": "VIDEO_ID",
          "direct_audio": "https://.../track.mp3",
          "audio_fallbacks": ["https://.../track.flac"],
          "duration_sec": 214
        }
      ]
    }
  ]
}
```

The app tries direct audio sources first, then the visible YouTube embed. Direct audio URLs are cached by the service worker. YouTube embeds cannot be cached or made offline.

The panel loads `manifest.json` from the `autonom-no-y/ipod-json` repository.
The manifest lists artist slugs and cartridge file paths; selecting an artist
fetches that one artist JSON cartridge from raw GitHub. Legacy `catalog.json`
entries are accepted as a fallback.

## Generate a discography

```powershell
.\scripts\export-releases.ps1 -ReleasesUrl "https://www.youtube.com/@ArtistHandle/releases" -OutputPath "artist_discography.json"
```

Requires `yt-dlp` on PATH. The script derives the artist from channel metadata/handle,
extracts album playlists from the Releases tab, and writes the cartridge format.
By default, releases whose track ownership does not match the channel are skipped
as featured/collaboration releases. Use `-IncludeFeatured` to include every
Releases-tab entry. Use `-ArtistOverride "Artist Name"` when channel metadata
cannot produce the desired display name.
When `-IncludeFeatured` is used, included albums receive `release_kind` and
`featured_artists` metadata. Featured/collaboration albums use their YouTube
channel names as the available featured-artist signal. Primary albums receive
an empty `featured_artists` list because channel ownership alone cannot safely
identify a featured artist on a primary album.

## PWA caching limitation

Browsers cannot read your home Wi-Fi SSID. Android Chrome can expose a general Wi-Fi/cellular connection type, while iOS Safari cannot reliably expose it. The app therefore provides manual cache/clear controls. Automatic Wi-Fi-only cache triggers require a native app or a platform API that exposes the SSID.
