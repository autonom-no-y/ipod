import "./style.css";
import { demoCartridge } from "./data";
import { lookupArtwork } from "./artwork";
import { cacheCurrentAlbum, clearAudioCache, isCached } from "./cache";
import type { Album, ArtistCartridge, Track } from "./types";

const MANIFEST_URL = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/manifest.json";
const LEGACY_CATALOG_URL = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json";
const AVATARS_URL = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/artist-avatars.json";
const RAW_BASE = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/";

interface CatalogEntry { title?: string; artist?: string; slug?: string; file: string; }
interface Catalog { artists?: CatalogEntry[]; cartridges?: CatalogEntry[]; }
interface QueueItem { cartridgeSlug: string; albumIndex: number; trackIndex: number; }

// ── State ──────────────────────────────────────────────────────────────────
let entries: CatalogEntry[] = [{ artist: "Demo Artist", slug: "demo-artist", file: "" }];
const artistCache = new Map<string, ArtistCartridge>([["demo-artist", demoCartridge]]);
const artworkCache = new Map<string, string>(); // "artistName:albumTitle" → url
const avatarMap = new Map<string, string>(); // output_name → artwork_url
let avatarObserver: IntersectionObserver | null = null;
let openArtistSlug = "";
const openAlbums = new Set<string>(); // "slug:albumIndex"

let queue: QueueItem[] = [];
let queueIndex = 0;
let isPlaying = false;
let currentAudio: HTMLAudioElement | null = null;
let nowItem: QueueItem | null = null;

// ── Helpers ────────────────────────────────────────────────────────────────
function entryName(e: CatalogEntry) { return e.artist ?? e.title ?? e.slug ?? "Unknown"; }
function entrySlug(e: CatalogEntry) { return e.slug ?? slugify(entryName(e)); }
function slugify(v: string) { return v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "artist"; }
function esc(v: string) { return v.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]!); }
function albumKey(slug: string, ai: number) { return `${slug}:${ai}`; }
async function fetchJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${url}`);
  return r.json() as Promise<T>;
}
function repoUrl(file: string) {
  if (!file || file.startsWith("/") || file.includes("\\") || file.split("/").includes("..")) throw new Error("Invalid cartridge path.");
  return `${RAW_BASE}${file}`;
}
function artKey(artist: string, album: string) { return `${artist}::${album}`; }
async function resolveArt(artist: string, albumTitle: string, jsonUrl: string): Promise<string> {
  if (jsonUrl) return jsonUrl;
  const key = artKey(artist, albumTitle);
  if (artworkCache.has(key)) return artworkCache.get(key)!;
  const found = await lookupArtwork(artist, albumTitle).catch(() => null);
  const url = found ?? "";
  artworkCache.set(key, url);
  return url;
}
function patchArtEl(el: HTMLElement | null, url: string) {
  if (!el || !url) return;
  el.innerHTML = `<img src="${esc(url)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">`;
}
function directSources(t: Track): string[] {
  return [t.direct_audio, ...(t.audio_fallbacks ?? [])].filter((v): v is string => Boolean(v));
}
function setMsg(text: string) { document.getElementById("message")!.textContent = text; }

// ── DOM scaffold ───────────────────────────────────────────────────────────
document.querySelector<HTMLDivElement>("#app")!.innerHTML = `
<div class="library" id="library">
  <div class="lib-header">
    <div class="lib-header-row">
      <div><div class="subtitle">Infinite iPod</div><h1>Artists</h1></div>
      <button class="util-btn" id="utilBtn">⚙ Utility</button>
    </div>
    <div class="alpha-bar" id="alphaBar"></div>
  </div>
  <div id="message"></div>
  <div class="artist-list" id="artistList"></div>
</div>

<div class="now-bar" id="nowBar">
  <div class="now-bar-main">
    <div class="now-art" id="nowArt">♬</div>
    <div class="now-info">
      <strong id="nowTitle">Not playing</strong>
      <span id="nowSub">—</span>
    </div>
    <div class="now-controls">
      <button class="btn-prev" id="btnPrev" title="Previous">⏮</button>
      <button class="btn-playpause" id="btnPlay" title="Play/Pause">▶</button>
      <button class="btn-next" id="btnNext" title="Next">⏭</button>
    </div>
  </div>
  <div class="now-progress"><div class="now-progress-fill" id="progressFill"></div></div>
</div>

<div id="ytContainer" class=""></div>

<div class="util-panel" id="utilPanel">
  <div class="util-sheet">
    <h2>Utility</h2>
    <label>Load artist JSON file<input id="fileInput" type="file" accept=".json,application/json" /></label>
    <label>Or paste JSON<textarea id="jsonInput" rows="6" placeholder='{"artist":"...","albums":[]}'></textarea></label>
    <div class="util-row"><button class="btn-accent" id="loadJsonBtn">Load JSON</button></div>
    <label style="margin-top:16px">Cache album audio
      <select id="albumSelect"></select>
    </label>
    <div class="util-row">
      <button id="cacheBtn">Cache album</button>
      <button id="clearBtn">Clear cache</button>
    </div>
    <button class="util-close" id="utilClose">Close</button>
  </div>
</div>
`;

// ── Element refs ───────────────────────────────────────────────────────────
const artistList = document.getElementById("artistList")!;
const alphaBar = document.getElementById("alphaBar")!;
const nowArt = document.getElementById("nowArt")!;
const nowTitle = document.getElementById("nowTitle")!;
const nowSub = document.getElementById("nowSub")!;
const btnPlay = document.getElementById("btnPlay")!;
const progressFill = document.getElementById("progressFill") as HTMLElement;
const ytContainer = document.getElementById("ytContainer")!;
const utilPanel = document.getElementById("utilPanel")!;
const albumSelect = document.getElementById("albumSelect") as HTMLSelectElement;

// ── Render ─────────────────────────────────────────────────────────────────
function renderAlphaBar() {
  const letters = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  alphaBar.innerHTML = letters.map(l => `<button data-letter="${l}">${l}</button>`).join("");
}

function setupAvatarObserver() {
  if (avatarObserver) avatarObserver.disconnect();
  avatarObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const img = entry.target as HTMLImageElement;
      if (img.dataset.src) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
      avatarObserver!.unobserve(img);
    }
  }, { rootMargin: "200px" });
  document.querySelectorAll<HTMLImageElement>(".artist-avatar img[data-src]").forEach(img => {
    avatarObserver!.observe(img);
  });
}

function renderArtistList() {
  const sorted = [...entries].sort((a, b) => entryName(a).localeCompare(entryName(b)));
  const groups = new Map<string, CatalogEntry[]>();
  for (const e of sorted) {
    const l = /^[A-Z]/i.test(entryName(e)) ? entryName(e)[0].toUpperCase() : "#";
    if (!groups.has(l)) groups.set(l, []);
    groups.get(l)!.push(e);
  }
  artistList.innerHTML = [...groups.entries()].map(([letter, group]) => `
    <div class="letter-group" id="letter-${letter}">
      <div class="letter-heading">${letter}</div>
      ${group.map(renderArtistItem).join("")}
    </div>`).join("");
  setupAvatarObserver();
}

function renderArtistItem(entry: CatalogEntry): string {
  const slug = entrySlug(entry);
  const name = entryName(entry);
  const loaded = artistCache.get(slug);
  const open = openArtistSlug === slug && Boolean(loaded);
  const albumCount = loaded ? `${loaded.albums.length} album${loaded.albums.length !== 1 ? "s" : ""}` : "";
  const firstAlbum = loaded?.albums[0];
  const firstArt = firstAlbum?.cover_url ?? firstAlbum?.artwork_url ?? avatarMap.get(slug) ?? "";
  const avatarInner = firstArt
    ? `<img data-src="${esc(firstArt)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
    : "♪";

  const panel = open ? `
    <div class="artist-panel">
      <div class="artist-actions">
        <button class="btn-play-all" data-play-artist="${slug}">▶ Play All</button>
        <button class="btn-shuffle-all" data-shuffle-artist="${slug}">⇄ Shuffle</button>
      </div>
      ${loaded!.albums.map((album, ai) => renderAlbumItem(slug, album, ai)).join("")}
    </div>` : "";

  return `
    <div class="artist-item${open ? " open" : ""}" id="artist-${slug}">
      <button class="artist-row" data-artist="${slug}">
        <div class="artist-avatar">${avatarInner}</div>
        <div class="artist-row-info">
          <strong>${esc(name)}</strong>
          <span>${albumCount}</span>
        </div>
        <span class="artist-row-chevron">›</span>
      </button>
      ${panel}
    </div>`;
}

function renderAlbumItem(slug: string, album: Album, ai: number): string {
  const key = albumKey(slug, ai);
  const open = openAlbums.has(key);
  const artUrl = album.cover_url ?? album.artwork_url ?? "";
  const artInner = artUrl ? `<img src="${esc(artUrl)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover;border-radius:8px">` : "♫";
  if (!artUrl) {
    const c = artistCache.get(slug);
    const artistName = c?.artist ?? slug;
    resolveArt(artistName, album.album_title, "").then(url => {
      patchArtEl(document.querySelector(`#album-${CSS.escape(key)} .album-art`), url);
    });
  }
  const trackCount = `${album.tracks.length} track${album.tracks.length !== 1 ? "s" : ""}`;

  const panel = open ? `
    <div class="album-panel">
      <div class="album-actions">
        <button class="btn-play-album" data-play-album="${slug}:${ai}">▶ Play Album</button>
        <button class="btn-shuffle-album" data-shuffle-album="${slug}:${ai}">⇄ Shuffle</button>
      </div>
      ${album.tracks.map((track, ti) => renderTrackRow(slug, ai, ti, track)).join("")}
    </div>` : "";

  return `
    <div class="album-item${open ? " open" : ""}" id="album-${key}">
      <button class="album-row" data-album="${key}">
        <div class="album-art">${artInner}</div>
        <div class="album-row-info">
          <strong>${esc(album.album_title)}</strong>
          <span>${trackCount}</span>
        </div>
        <span class="album-row-chevron">›</span>
      </button>
      ${panel}
    </div>`;
}

function renderTrackRow(slug: string, ai: number, ti: number, track: Track): string {
  const playing = nowItem?.cartridgeSlug === slug && nowItem.albumIndex === ai && nowItem.trackIndex === ti && isPlaying;
  const num = track.track_number ?? ti + 1;
  const dur = track.duration_sec ? formatDur(track.duration_sec) : "";
  return `
    <button class="track-row${playing ? " playing" : ""}" data-play-track="${slug}:${ai}:${ti}">
      <span class="track-num">${playing ? "▶" : num}</span>
      <span class="track-info">
        <strong>${esc(track.title)}</strong>
        ${dur ? `<span>${dur}</span>` : ""}
      </span>
      <span class="track-play-btn">${playing ? "▶" : "▷"}</span>
    </button>`;
}

function formatDur(sec: number): string {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

// ── Now-playing bar ────────────────────────────────────────────────────────
function updateNowBar() {
  if (!nowItem) { nowTitle.textContent = "Not playing"; nowSub.textContent = "—"; return; }
  const c = artistCache.get(nowItem.cartridgeSlug)!;
  const album = c.albums[nowItem.albumIndex];
  const track = album.tracks[nowItem.trackIndex];
  nowTitle.textContent = track.title;
  nowSub.textContent = `${track.artist ?? album.artist ?? c.artist} · ${album.album_title}`;
  btnPlay.textContent = isPlaying ? "⏸" : "▶";

  // artwork
  nowArt.innerHTML = "♬";
  const artUrl = track.artwork_url ?? album.cover_url ?? album.artwork_url ?? "";
  const captured = nowItem;
  resolveArt(track.artist ?? c.artist, album.album_title, artUrl).then(url => {
    if (nowItem === captured) patchArtEl(nowArt, url);
  });
}

// ── Playback ───────────────────────────────────────────────────────────────
async function playItem(item: QueueItem): Promise<void> {
  nowItem = item;
  isPlaying = true;
  updateNowBar();
  renderArtistList(); // refresh playing highlight

  const c = artistCache.get(item.cartridgeSlug)!;
  const track = c.albums[item.albumIndex].tracks[item.trackIndex];

  if (currentAudio) { currentAudio.pause(); currentAudio.onended = null; currentAudio = null; }
  ytContainer.className = "";
  ytContainer.innerHTML = "";

  // try direct audio
  for (const src of directSources(track)) {
    const cached = await isCached(src);
    const audio = new Audio(src);
    audio.onended = () => advanceQueue();
    audio.ontimeupdate = () => {
      if (audio.duration) progressFill.style.width = `${(audio.currentTime / audio.duration) * 100}%`;
    };
    try {
      await audio.play();
      currentAudio = audio;
      setMsg(cached ? "Playing cached audio." : "Playing.");
      return;
    } catch { continue; }
  }

  // YouTube fallback
  if (track.youtube_id) {
    ytContainer.className = "visible";
    ytContainer.innerHTML = `
      <button id="ytClose" style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,.7);color:#fff;border-radius:50%;width:22px;height:22px;font-size:12px;display:grid;place-items:center;z-index:1">✕</button>
      <iframe src="https://www.youtube-nocookie.com/embed/${track.youtube_id}?autoplay=1&playsinline=1&rel=0"
        allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen
        style="width:100%;height:100%;border:0;border-radius:10px"></iframe>`;
    document.getElementById("ytClose")?.addEventListener("click", () => { ytContainer.className = ""; ytContainer.innerHTML = ""; });
    setMsg("Playing via YouTube.");
  } else {
    setMsg("No playable source.");
    isPlaying = false;
    updateNowBar();
  }
}

function advanceQueue() {
  if (queueIndex < queue.length - 1) {
    queueIndex++;
    void playItem(queue[queueIndex]);
  } else {
    isPlaying = false;
    progressFill.style.width = "0%";
    updateNowBar();
    renderArtistList();
  }
}

function buildArtistQueue(slug: string, shuffle = false): QueueItem[] {
  const c = artistCache.get(slug)!;
  const items: QueueItem[] = c.albums.flatMap((album, ai) =>
    album.tracks.map((_, ti) => ({ cartridgeSlug: slug, albumIndex: ai, trackIndex: ti }))
  );
  if (shuffle) for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function buildAlbumQueue(slug: string, ai: number, shuffle = false): QueueItem[] {
  const c = artistCache.get(slug)!;
  const items: QueueItem[] = c.albums[ai].tracks.map((_, ti) => ({ cartridgeSlug: slug, albumIndex: ai, trackIndex: ti }));
  if (shuffle) for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function startQueue(items: QueueItem[]) {
  queue = items;
  queueIndex = 0;
  void playItem(queue[0]);
}

// ── Artist loading ─────────────────────────────────────────────────────────
async function toggleArtist(slug: string): Promise<void> {
  if (openArtistSlug === slug) {
    openArtistSlug = "";
    renderArtistList();
    return;
  }
  openArtistSlug = slug;
  if (!artistCache.has(slug)) {
    const entry = entries.find(e => entrySlug(e) === slug);
    if (!entry?.file) { setMsg("Artist not loaded."); return; }
    setMsg(`Loading ${entryName(entry)}…`);
    try {
      const data = await fetchJson<ArtistCartridge>(repoUrl(entry.file));
      artistCache.set(slug, data);
      setMsg("");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Load failed.");
      openArtistSlug = "";
      renderArtistList();
      return;
    }
  }
  renderArtistList();
  requestAnimationFrame(() => document.getElementById(`artist-${slug}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
}

// ── Utility panel helpers ──────────────────────────────────────────────────
function populateAlbumSelect() {
  if (!nowItem) return;
  const c = artistCache.get(nowItem.cartridgeSlug);
  if (!c) return;
  albumSelect.innerHTML = c.albums.map((a, i) => `<option value="${i}">${esc(a.album_title)}</option>`).join("");
}

function loadCartridge(value: ArtistCartridge) {
  if (typeof value.artist !== "string" || !Array.isArray(value.albums) || !value.albums.length)
    throw new Error("Cartridge needs artist and non-empty albums.");
  const slug = value.slug || slugify(value.artist);
  const normalized = { ...value, slug };
  artistCache.set(slug, normalized);
  if (!entries.find(e => entrySlug(e) === slug)) {
    entries.push({ artist: normalized.artist, slug, file: "" });
    entries.sort((a, b) => entryName(a).localeCompare(entryName(b)));
  }
  openArtistSlug = slug;
  renderArtistList();
}

// ── Event delegation ───────────────────────────────────────────────────────
artistList.addEventListener("click", async (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (!btn) return;

  // Artist toggle
  if (btn.dataset.artist) { await toggleArtist(btn.dataset.artist); return; }

  // Album toggle
  if (btn.dataset.album) {
    const key = btn.dataset.album;
    openAlbums.has(key) ? openAlbums.delete(key) : openAlbums.add(key);
    renderArtistList();
    requestAnimationFrame(() => document.getElementById(`album-${key}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
    return;
  }

  // Play track
  if (btn.dataset.playTrack) {
    const [slug, ai, ti] = btn.dataset.playTrack.split(":");
    // build queue from album, start at this track
    const albumItems = buildAlbumQueue(slug, Number(ai));
    const startIdx = albumItems.findIndex(item => item.trackIndex === Number(ti));
    queue = albumItems;
    queueIndex = startIdx >= 0 ? startIdx : 0;
    void playItem(queue[queueIndex]);
    return;
  }

  // Play artist
  if (btn.dataset.playArtist) { startQueue(buildArtistQueue(btn.dataset.playArtist)); return; }
  if (btn.dataset.shuffleArtist) { startQueue(buildArtistQueue(btn.dataset.shuffleArtist, true)); return; }

  // Play album
  if (btn.dataset.playAlbum) {
    const [slug, ai] = btn.dataset.playAlbum.split(":");
    startQueue(buildAlbumQueue(slug, Number(ai)));
    return;
  }
  if (btn.dataset.shuffleAlbum) {
    const [slug, ai] = btn.dataset.shuffleAlbum.split(":");
    startQueue(buildAlbumQueue(slug, Number(ai), true));
    return;
  }
});

alphaBar.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!btn?.dataset.letter) return;
  document.getElementById(`letter-${btn.dataset.letter}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.getElementById("btnPlay")!.addEventListener("click", () => {
  if (!nowItem) return;
  if (currentAudio) {
    if (currentAudio.paused) { void currentAudio.play(); isPlaying = true; }
    else { currentAudio.pause(); isPlaying = false; }
    btnPlay.textContent = isPlaying ? "⏸" : "▶";
  }
});
document.getElementById("btnPrev")!.addEventListener("click", () => {
  if (queueIndex > 0) { queueIndex--; void playItem(queue[queueIndex]); }
});
document.getElementById("btnNext")!.addEventListener("click", () => {
  if (queueIndex < queue.length - 1) { queueIndex++; void playItem(queue[queueIndex]); }
});

// Utility panel
document.getElementById("utilBtn")!.addEventListener("click", () => { populateAlbumSelect(); utilPanel.classList.add("open"); });
document.getElementById("utilClose")!.addEventListener("click", () => utilPanel.classList.remove("open"));
utilPanel.addEventListener("click", (e) => { if (e.target === utilPanel) utilPanel.classList.remove("open"); });

document.getElementById("fileInput")!.addEventListener("change", async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try { loadCartridge(JSON.parse(await file.text()) as ArtistCartridge); setMsg(`Loaded ${file.name}.`); }
  catch (err) { setMsg(err instanceof Error ? err.message : "Load failed."); }
});
document.getElementById("loadJsonBtn")!.addEventListener("click", () => {
  try { loadCartridge(JSON.parse((document.getElementById("jsonInput") as HTMLTextAreaElement).value) as ArtistCartridge); setMsg("Loaded JSON."); }
  catch (err) { setMsg(err instanceof Error ? err.message : "Invalid JSON."); }
});
document.getElementById("cacheBtn")!.addEventListener("click", async () => {
  if (!nowItem) { setMsg("Nothing playing."); return; }
  const c = artistCache.get(nowItem.cartridgeSlug)!;
  const ai = Number(albumSelect.value);
  const urls = c.albums[ai].tracks.flatMap(directSources);
  if (!urls.length) { setMsg("No direct audio URLs."); return; }
  try { await cacheCurrentAlbum(urls); setMsg(`Cached ${urls.length} source(s).`); }
  catch (err) { setMsg(err instanceof Error ? err.message : "Cache failed."); }
});
document.getElementById("clearBtn")!.addEventListener("click", async () => {
  await clearAudioCache(); setMsg("Cache cleared.");
});

// ── Service worker ─────────────────────────────────────────────────────────
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined));
}

// ── Boot ───────────────────────────────────────────────────────────────────
renderAlphaBar();
renderArtistList();
updateNowBar();

async function loadCatalog() {
  try {
    let catalog: Catalog;
    try { catalog = await fetchJson<Catalog>(MANIFEST_URL); }
    catch { catalog = await fetchJson<Catalog>(LEGACY_CATALOG_URL); }
    const found = catalog.artists ?? catalog.cartridges;
    if (!Array.isArray(found)) throw new Error("Manifest needs an artists array.");
    entries = found;
    entries.sort((a, b) => entryName(a).localeCompare(entryName(b)));
    renderAlphaBar();
    renderArtistList();
  } catch (err) {
    setMsg(err instanceof Error ? err.message : "Could not load catalog.");
    renderAlphaBar();
    renderArtistList();
  }
}
async function loadAvatars() {
  try {
    const map = await fetchJson<Record<string, string>>(AVATARS_URL);
    for (const [slug, url] of Object.entries(map)) avatarMap.set(slug, url);
    renderArtistList();
  } catch { /* non-fatal */ }
}

void loadCatalog();
void loadAvatars();
