# ipod Roadmap

## What This Repo Does

Phone-first PWA iPod interface. Reads cartridge JSONs from `ipod-json` on demand, plays audio via YouTube nocookie embed, displays album art served from Cloudflare R2.

---

## The 4-Repo Pipeline (Big Picture)

```
ipod-artist  →  ipod-covers  →  ipod-json  →  ipod
                                              (this repo)
```

- **ipod-artist** — discovers artists, enriches with MusicBrainz data, stores `artists.csv` with `cover_art_url` (R2 portrait URLs after ipod-covers runs)
- **ipod-covers** — downloads artist portraits + album art, uploads to R2, triggers ipod-json rebuild
- **ipod-json** — generates cartridge JSONs, serves `catalog.json`, `artists.json`, `topic-artists.json` via GitHub Pages
- **ipod** — this app, reads everything from ipod-json GitHub Pages ← you are here

---

## Current State

### What works
- [x] Artist list with A–Z alpha scrubber
- [x] Lazy-loaded artist avatars via `IntersectionObserver`
- [x] On-demand cartridge loading (tap artist → fetch JSON)
- [x] Album art from R2 CDN (`artwork_url` in cartridge)
- [x] Track list with play/pause, prev/next, progress bar
- [x] Play All / Shuffle per artist and per album
- [x] YouTube nocookie embed for playback
- [x] Now-playing bar with artwork, title, artist · album
- [x] `mediaSession` API — lock screen controls, artwork
- [x] PWA — installable, service worker, manifest
- [x] Safe area insets (iPhone notch/home bar)
- [x] Utility panel — cache album audio, clear cache

### Known issues / immediate fixes
- [ ] `AVATARS_URL` still points at `artist-avatars.json` — that file is deleted. Switch to `artists.json` and read `cover_art_url` per artist row instead
- [ ] README still references `artist-avatars.json` and the old 3-repo structure — update to 4-repo pipeline

---

## Immediate Fix (do before anything else)

### Swap avatar source from `artist-avatars.json` → `artists.json`

**Problem**: `main.ts` loads `artist-avatars.json` (a `{ output_name: url }` flat map) to populate artist portrait images. That file is retired — `cover_art_url` in `artists.json` is the canonical source going forward.

**Change in `main.ts`**:
- Replace `AVATARS_URL` with the `artists.json` GitHub Pages URL
- In `loadAvatars()`, parse the array and build the same `avatarMap` using `slug → cover_art_url`
- Skip entries where `cover_art_url` is empty or not an R2 URL (source URLs from MusicBrainz/Deezer are not yet uploaded)

Everything else — `avatarMap`, `IntersectionObserver`, in-place patching — stays identical. Zero visual change.

---

## Future Features (after pipeline is tested and passing)

These are deferred until the full pipeline runs end-to-end and artist portrait URLs are confirmed live in `artists.json`.

### 1. Artist detail page / expanded header
When an artist is opened, show a full-bleed portrait banner at the top of their panel using `cover_art_url`. Currently the panel just drops straight into the album list. A large portrait + artist name + metadata (origin, formed year, active status — all available in `artists.json`) would make it feel like a real music app.

Fields available from `artists.json`:
- `cover_art_url` — R2 portrait
- `origin` — city/country
- `formed_year`
- `active` — boolean
- `sort_name` — for display sorting
- `one_hit_wonder` — badge
- `featured_track` — could auto-queue on open

### 2. Featured track auto-play hint
`featured_track` field in `artists.json` — show a "Featured" badge on that track row and optionally auto-queue it when the artist is opened for the first time.

### 3. One-hit wonder badge
`one_hit_wonder: true` in `artists.json` — show a small badge on the artist row. Useful for filtering or just as a visual cue.

### 4. Search
Filter the artist list in real time as the user types. No network request — filter against the already-loaded `entries` array. Replaces the alpha scrubber while active.

### 5. Topic artists
`topic-artists.json` exists in ipod-json but the UI never loads it. These are artists without an official YouTube channel (auto-generated Topic pages). They have cartridges too — they should appear in the artist list, visually identical to regular artists.

### 6. Now-playing expanded view
Tap the now-playing bar to expand it full-screen: large album art, track title, artist, scrubber, controls. Currently the bar is fixed-height with no tap target to expand.

### 7. Queue view
Show the current queue as a scrollable list. Tap any item to jump to it. Accessible from the now-playing bar or a dedicated button.

### 8. Universal README with live stats
Deferred until all 4 repos are complete. Will show total artists, albums, tracks counts fetched from `catalog.json` at runtime. Each repo README will have a "you are here" marker in the pipeline diagram.

---

## Architecture Notes

- **No framework** — vanilla TypeScript + Vite. Keep it that way. The codebase is small enough that React/Vue would add more complexity than it removes.
- **No router** — single page, state managed in memory. Artist/album open state lives in `openArtistSlug` + `openAlbums` set.
- **Render strategy** — full `innerHTML` re-render on state change with targeted DOM patches (`patchPlayingRows`, `patchArtEl`) to avoid flicker on playback state changes. Works fine at current scale.
- **Artwork fallback chain** — `track.artwork_url` → `album.artwork_url` → `album.cover_url` → iTunes API lookup via `lookupArtwork()`. R2 URLs short-circuit the chain immediately.
- **YouTube playback** — nocookie embed reused across tracks via `loadVideoById` to preserve iOS gesture unlock. Direct audio tried first; YT is fallback.

---

## Secrets / Config

No secrets in this repo. All data is read from public GitHub Pages URLs. YouTube embed uses `youtube-nocookie.com`.

| URL | Purpose |
|---|---|
| `https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json` | Cartridge index |
| `https://autonom-no-y.github.io/ipod-json/artists.json` | Artist data + portrait URLs |
| `https://autonom-no-y.github.io/ipod-json/topic-artists.json` | Topic channel artists |
| `https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/cartridges/{output_name}.json` | Per-artist cartridge |
