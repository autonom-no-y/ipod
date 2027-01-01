import "./style.css";
import { demoCartridge } from "./data";
import { lookupArtwork } from "./artwork";
import { cacheCurrentAlbum, clearAudioCache, isCached } from "./cache";
import type { Album, ArtistCartridge, Track } from "./types";

const CATALOG_URL = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json";
const ARTISTS_URL = "https://autonom-no-y.github.io/ipod-json/artists.json";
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

// ── YouTube IFrame API ─────────────────────────────────────────────────────
declare global { interface Window { YT: typeof YT; onYouTubeIframeAPIReady: () => void; } }
let ytPlayer: YT.Player | null = null;
let ytReady = false;
let ytPendingVideoId: string | null = null;

function loadYTApi() {
  if (document.getElementById("yt-api-script")) return;
  const s = document.createElement("script");
  s.id = "yt-api-script";
  s.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(s);
}
window.onYouTubeIframeAPIReady = () => {
  ytReady = true;
  if (ytPendingVideoId) { playYT(ytPendingVideoId); ytPendingVideoId = null; }
};
function playYT(videoId: string) {
  if (!ytReady) { ytPendingVideoId = videoId; loadYTApi(); return; }
  ytContainer.className = "visible";
  if (ytPlayer) {
    // Reuse existing player — iOS allows loadVideoById on an already-unlocked player
    ytPlayer.loadVideoById(videoId);
    return;
  }
  ytContainer.innerHTML = `<div id="ytPlayerEl"></div><button id="ytClose">✕</button>`;
  document.getElementById("ytClose")!.addEventListener("click", closeYT);
  ytPlayer = new window.YT.Player("ytPlayerEl", {
    width: "100%", height: "100%",
    videoId,
    host: "https://www.youtube-nocookie.com",
    playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
    events: {
      onStateChange(e: YT.OnStateChangeEvent) {
        if (e.data === window.YT.PlayerState.ENDED) advanceQueue();
        if (e.data === window.YT.PlayerState.PLAYING) syncPlayState(true);
        if (e.data === window.YT.PlayerState.PAUSED) syncPlayState(false);
      }
    }
  });
}
function closeYT() {
  ytPlayer?.stopVideo();
  ytPlayer?.destroy();
  ytPlayer = null;
  ytContainer.className = "";
  ytContainer.innerHTML = "";
  syncPlayState(false);
}
loadYTApi();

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
    <p class="util-note">To reduce ads, <a href="https://youtube.com" target="_blank" rel="noopener">sign in to YouTube</a> with a Premium account in your browser — the player picks it up automatically.</p>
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

// ── Targeted DOM patches (avoid full re-render) ──────────────────────────
function patchPlayingRows() {
  document.querySelectorAll<HTMLElement>(".track-row").forEach(row => {
    const [slug, ai, ti] = (row.dataset.playTrack ?? "").split(":");
    const playing = nowItem?.cartridgeSlug === slug &&
      nowItem.albumIndex === Number(ai) && nowItem.trackIndex === Number(ti) && isPlaying;
    row.classList.toggle("playing", playing);
    const num = row.querySelector(".track-num");
    const btn = row.querySelector(".track-play-btn");
    if (num) num.textContent = playing ? "▶" : (row.dataset.trackNum ?? "");
    if (btn) btn.textContent = playing ? "▶" : "▷";
  });
}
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
    <button class="track-row${playing ? " playing" : ""}" data-play-track="${slug}:${ai}:${ti}" data-track-num="${num}">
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
  if (!nowItem) { nowTitle.textContent = "Not playing"; nowSub.textContent = "—"; nowArt.innerHTML = "♬"; return; }
  const c = artistCache.get(nowItem.cartridgeSlug)!;
  const album = c.albums[nowItem.albumIndex];
  const track = album.tracks[nowItem.trackIndex];
  nowTitle.textContent = track.title;
  nowSub.textContent = `${track.artist ?? album.artist ?? c.artist} · ${album.album_title}`;
  btnPlay.textContent = isPlaying ? "⏸" : "▶";

  // mediaSession metadata (handlers registered once at boot)
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist ?? album.artist ?? c.artist,
      album: album.album_title,
    });
  }

  // artwork
  nowArt.innerHTML = "♬";
  const artUrl = track.artwork_url ?? album.cover_url ?? album.artwork_url ?? "";
  const captured = nowItem;
  resolveArt(track.artist ?? c.artist, album.album_title, artUrl).then(url => {
    if (nowItem !== captured) return;
    patchArtEl(nowArt, url);
    if ("mediaSession" in navigator && navigator.mediaSession.metadata && url)
      navigator.mediaSession.metadata.artwork = [{ src: url }];
  });
}

// ── Playback ───────────────────────────────────────────────────────────────
async function playItem(item: QueueItem): Promise<void> {
  nowItem = item;
  isPlaying = true;
  updateNowBar();
  patchPlayingRows();

  const c = artistCache.get(item.cartridgeSlug)!;
  const track = c.albums[item.albumIndex].tracks[item.trackIndex];

  if (currentAudio) { currentAudio.pause(); currentAudio.onended = null; currentAudio = null; }

  const sources = directSources(track);

  // Stop YT if switching to direct audio; keep player alive for loadVideoById reuse on YT tracks
  if (ytPlayer && sources.length) { ytPlayer.stopVideo(); ytContainer.className = ""; }

  // If no direct sources, go straight to YouTube synchronously (preserves iOS gesture context)
  if (!sources.length) {
    if (track.youtube_id) { playYT(track.youtube_id); setMsg("Playing via YouTube."); }
    else { setMsg("No playable source."); isPlaying = false; updateNowBar(); }
    return;
  }

  // Try direct audio (async is fine here — no YT needed)
  for (const src of sources) {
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

  // Direct audio failed — but gesture context is now gone on iOS, so we can't autoplay YT here.
  // Best we can do is show the player and let the user tap play.
  if (track.youtube_id) { playYT(track.youtube_id); setMsg("Playing via YouTube."); }
  else { setMsg("No playable source."); isPlaying = false; updateNowBar(); }
}

function advanceQueue() {
  if (queueIndex < queue.length - 1) {
    queueIndex++;
    void playItem(queue[queueIndex]);
  } else {
    isPlaying = false;
    progressFill.style.width = "0%";
    updateNowBar();
    patchPlayingRows();
  }
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildArtistQueue(slug: string, shuffle = false): QueueItem[] {
  const c = artistCache.get(slug)!;
  const items: QueueItem[] = c.albums.flatMap((album, ai) =>
    album.tracks.map((_, ti) => ({ cartridgeSlug: slug, albumIndex: ai, trackIndex: ti }))
  );
  return shuffle ? shuffleInPlace(items) : items;
}

function buildAlbumQueue(slug: string, ai: number, shuffle = false): QueueItem[] {
  const c = artistCache.get(slug)!;
  const items: QueueItem[] = c.albums[ai].tracks.map((_, ti) => ({ cartridgeSlug: slug, albumIndex: ai, trackIndex: ti }));
  return shuffle ? shuffleInPlace(items) : items;
}

function startQueue(items: QueueItem[]) {
  if (!items.length) return;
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
  requestAnimationFrame(() => document.getElementById(`artist-${slug}`)?.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "nearest" }));
}

// ── Utility panel helpers ──────────────────────────────────────────────────
function populateAlbumSelect() {
  if (!nowItem) return;
  const c = artistCache.get(nowItem.cartridgeSlug);
  if (!c) return;
  albumSelect.innerHTML = c.albums.map((a, i) => `<option value="${i}">${esc(a.album_title)}</option>`).join("");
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
    requestAnimationFrame(() => document.getElementById(`album-${key}`)?.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: "nearest" }));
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

function syncPlayState(playing: boolean) {
  isPlaying = playing;
  btnPlay.textContent = playing ? "⏸" : "▶";
  if ("mediaSession" in navigator) navigator.mediaSession.playbackState = playing ? "playing" : "paused";
  patchPlayingRows();
}
function togglePlayPause() {
  if (!nowItem) return;
  if (currentAudio) {
    if (currentAudio.paused) {
      currentAudio.play().then(() => syncPlayState(true)).catch(() => syncPlayState(false));
      return;
    } else {
      currentAudio.pause();
      syncPlayState(false);
      return;
    }
  } else if (ytPlayer) {
    const state = ytPlayer.getPlayerState();
    if (state === window.YT.PlayerState.PLAYING) ytPlayer.pauseVideo();
    else ytPlayer.playVideo();
    // YT onStateChange handles syncPlayState
    return;
  }
}
function prevTrack() { if (queueIndex > 0) { queueIndex--; void playItem(queue[queueIndex]); } }
function nextTrack() { if (queueIndex < queue.length - 1) { queueIndex++; void playItem(queue[queueIndex]); } }
document.getElementById("btnPlay")!.addEventListener("click", togglePlayPause);
document.getElementById("btnPrev")!.addEventListener("click", prevTrack);
document.getElementById("btnNext")!.addEventListener("click", nextTrack);

// Utility panel
document.getElementById("utilBtn")!.addEventListener("click", () => { populateAlbumSelect(); utilPanel.classList.add("open"); });
document.getElementById("utilClose")!.addEventListener("click", () => utilPanel.classList.remove("open"));
utilPanel.addEventListener("click", (e) => { if (e.target === utilPanel) utilPanel.classList.remove("open"); });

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

// Register mediaSession handlers once
if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", togglePlayPause);
  navigator.mediaSession.setActionHandler("pause", togglePlayPause);
  navigator.mediaSession.setActionHandler("previoustrack", prevTrack);
  navigator.mediaSession.setActionHandler("nexttrack", nextTrack);
}

async function loadCatalog() {
  try {
    const catalog = await fetchJson<Catalog>(CATALOG_URL);
    const found = catalog.artists ?? catalog.cartridges;
    if (!Array.isArray(found)) throw new Error("Manifest needs an artists array.");
    entries = found;
    entries.sort((a, b) => entryName(a).localeCompare(entryName(b)));
  } catch (err) {
    setMsg(err instanceof Error ? err.message : "Could not load catalog.");
  } finally {
    renderAlphaBar();
    renderArtistList();
  }
}
async function loadAvatars() {
  try {
    const artists = await fetchJson<Array<{ slug?: string; cover_art_url?: string }>>(ARTISTS_URL);
    for (const row of artists) {
      const slug = row.slug;
      const url = row.cover_art_url;
      if (!slug || !url || !url.startsWith("https://ipod-covers.loyal-9.llc")) continue;
      avatarMap.set(slug, url);
      const avatar = document.querySelector<HTMLElement>(`#artist-${CSS.escape(slug)} .artist-avatar`);
      if (avatar && !avatar.querySelector("img")) {
        avatar.innerHTML = `<img src="${esc(url)}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
      }
    }
  } catch { /* non-fatal */ }
}

void loadCatalog();
void loadAvatars();
