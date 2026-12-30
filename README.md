# ipod

A web-based iPod interface PWA. Reads cartridge JSON files from `ipod-json` to populate the music library and displays cover art using the `artwork_url` field in each album entry.

---

## The Three Repos

### [ipod](https://github.com/autonom-no-y/ipod) ← you are here
The front-end. A phone-first PWA that loads artist cartridges on demand, plays audio via YouTube embed, and displays cover art served from Cloudflare R2.

### [ipod-json](https://github.com/autonom-no-y/ipod-json)
The cartridge builder. Scripts pull YouTube Music playlist data and generate the JSON cartridge files consumed by this app. Maintains `catalog.json`, `albums.csv`, and `artist-avatars.json`.

### [ipod-covers](https://github.com/autonom-no-y/ipod-covers)
The artwork pipeline. Fetches cover art from YouTube Music, uploads it to Cloudflare R2, and patches the CDN URLs back into the cartridges via GitHub Actions.

---

## How It Works

```
catalog.json + artist-avatars.json
        │
        │  fetched on boot
        ▼
Artist list renders with lazy-loaded avatars
        │
        │  user taps artist
        ▼
cartridges/<output_name>.json fetched on demand
        │
        │  user taps track
        ▼
YouTube nocookie embed plays track
```

---

## URLs

```text
https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json
https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/artist-avatars.json
https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/cartridges/<output_name>.json
```

---

## Run locally

```powershell
npm install
npm run dev
```

Open the shown URL in your browser. For PWA install and service worker testing use a secure HTTPS host or localhost.

---

## Cartridge format

```json
{
  "artist": "Artist Name",
  "slug": "artist-name",
  "updated_at": "2026-12-28",
  "albums": [
    {
      "album_title": "Album Title",
      "album_id": "OLAK5uy_...",
      "artwork_url": "https://ipod-covers.loyal-9.llc/...",
      "tracks": [
        {
          "track_number": 1,
          "title": "Track Title",
          "youtube_id": "VIDEO_ID",
          "duration_sec": 214
        }
      ]
    }
  ]
}
```

---

## Workflows

| workflow | trigger | purpose |
|---|---|---|
| `deploy-pages.yml` | push to `main` | builds and deploys to GitHub Pages |

---

## Dependencies

```
vite
typescript
```

```
npm install
```
