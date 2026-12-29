# Infinite iPod

Phone-first PWA prototype with a visible YouTube-nocookie embed and direct-audio fallbacks.

## Run

```powershell
npm install
npm run dev
```

Open the shown URL on your phone. For PWA install and service-worker testing, use a secure HTTPS host or localhost.

## JSON cartridge

```json
{
  "cartridge_title": "My crate",
  "artist": "Artist",
  "albums": [
    {
      "album_title": "Album",
      "artist": "Artist",
      "artwork_url": "https://...",
      "tracks": [
        {
          "track_number": 1,
          "title": "Track",
          "artist": "Artist",
          "album": "Album",
          "youtube_id": "VIDEO_ID",
          "direct_audio": "https://.../track.mp3",
          "audio_fallbacks": ["https://.../track.flac"],
          "artwork_url": "https://..."
        }
      ]
    }
  ]
}
```

The app tries direct audio sources first, then the visible YouTube embed. Direct audio URLs are cached by the service worker. YouTube embeds cannot be cached or made offline.

The panel also loads the catalog from the `autonom-no-y/ipod-json` repository.
Choose a repository cartridge and tap **Load repository cartridge**. The catalog
and cartridge files are fetched from raw GitHub URLs.

## Generate a discography

```powershell
.\scripts\export-releases.ps1 -ReleasesUrl "https://www.youtube.com/@ArtistHandle/releases" -OutputPath "artist_discography.json"
```

Requires `yt-dlp` on PATH. The script extracts album playlists from the Releases tab and writes the cartridge format.

## PWA caching limitation

Browsers cannot read your home Wi-Fi SSID. Android Chrome can expose a general Wi-Fi/cellular connection type, while iOS Safari cannot reliably expose it. The app therefore provides manual cache/clear controls. Automatic Wi-Fi-only cache triggers require a native app or a platform API that exposes the SSID.
