# ipod

A web-based iPod interface PWA. Reads cartridge JSON files from `ipod-json` to populate the music library and displays cover art using the `artwork_url` field in each album entry.

---

## The Four Repos

### [ipod-artist](https://github.com/autonom-no-y/ipod-artist)
Discovers artists, enriches with MusicBrainz data, stores `artists.csv` with `cover_art_url` values (R2 portrait URLs after ipod-covers runs).

### [ipod-covers](https://github.com/autonom-no-y/ipod-covers)
The artwork pipeline. Downloads artist portraits and album art, uploads to Cloudflare R2, writes R2 URLs back to `artists.csv`, triggers ipod-json rebuild.

### [ipod-json](https://github.com/autonom-no-y/ipod-json)
The cartridge builder. Scripts pull YouTube Music playlist data and generate the JSON cartridge files consumed by this app. Maintains `catalog.json`, `artists.json`, `topic-artists.json`, and `albums.csv`.

### [ipod](https://github.com/autonom-no-y/ipod) ← you are here
The front-end. A phone-first PWA that loads artist cartridges on demand, plays audio via YouTube embed, and displays cover art served from Cloudflare R2.

---

## How It Works

```
ipod-artist  →  ipod-covers  →  ipod-json  →  ipod
                                              (this app)
```

```
catalog.json + artists.json
        │
        │  fetched on boot
        ▼
Artist list renders with lazy-loaded portraits (cover_art_url from artists.json)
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
https://autonom-no-y.github.io/ipod-json/artists.json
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
