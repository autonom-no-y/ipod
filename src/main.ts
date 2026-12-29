import "./style.css";
import { demoCartridge } from "./data";
import { lookupArtwork } from "./artwork";
import { cacheCurrentAlbum, clearAudioCache, isCached } from "./cache";
import type { Album, ArtistCartridge, Track } from "./types";

const MANIFEST_URL = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/manifest.json";
const LEGACY_CATALOG_URL = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json";
const RAW_BASE = "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/";

interface CatalogEntry {
  title?: string;
  artist?: string;
  slug?: string;
  file: string;
}
interface Catalog {
  artists?: CatalogEntry[];
  cartridges?: CatalogEntry[];
}
interface QueueItem { albumIndex: number; trackIndex: number }

const app = document.querySelector<HTMLDivElement>("#app")!;
let cartridge: ArtistCartridge = demoCartridge;
let albumIndex = 0;
let trackIndex = 0;
let currentAudio: HTMLAudioElement | null = null;
let entries: CatalogEntry[] = [{ artist: "Demo Artist", slug: "demo-artist", file: "" }];
let expandedSlug = "demo-artist";
const artistCache = new Map<string, ArtistCartridge>([["demo-artist", demoCartridge]]);
let shuffleActive = false;
let shuffleQueue: QueueItem[] = [];
let shuffleQueueIndex = 0;

app.innerHTML = `
  <div class="portrait-video"><div id="portraitYoutube" class="youtube"></div></div>
  <main class="shell">
    <section class="ipod">
      <div class="screen">
        <div class="status"><span>Infinite iPod</span><span id="network">online</span></div>
        <div class="screen-content">
          <div id="artwork" class="artwork">♬</div>
          <div class="now"><span id="albumLabel"></span><strong id="trackLabel"></strong><span id="artistLabel"></span><button id="playButton" class="play">▶ Play</button></div>
        </div>
        <div id="youtube" class="youtube"></div>
      </div>
      <div class="wheel" id="wheel">
        <button class="menu" data-action="menu">MENU</button>
        <button class="prev" data-action="prev">◀◀</button>
        <button class="next" data-action="next">▶▶</button>
        <button class="playpause" data-action="playpause">▶▮▮</button>
        <button class="center" data-action="select">SELECT</button>
      </div>
    </section>
    <section class="browser">
      <header class="browser-header"><div><span class="eyebrow">Infinite iPod</span><h1>Artists</h1></div><button id="utilityButton">＋ JSON</button></header>
      <div id="alphabet" class="alphabet"></div>
      <div id="message" role="status"></div>
      <div id="artistList" class="artist-list"></div>
    </section>
    <aside class="panel" id="panel">
      <h2>JSON utility</h2>
      <label>Load artist JSON <input id="file" type="file" accept=".json,application/json" /></label>
      <label>Or paste JSON <textarea id="json" rows="8" placeholder='{"artist":"Artist","slug":"artist","albums":[...]}'></textarea></label>
      <button id="loadJson">Load pasted JSON</button>
      <label>Album <select id="albumSelect"></select></label>
      <label>Track <select id="trackSelect"></select></label>
      <div class="actions"><button id="cacheAlbum">Cache direct audio album</button><button id="clearCache">Clear audio cache</button></div>
      <button id="closePanel" class="close-panel">Close</button>
    </aside>
  </main>
`;

const albumSelect = document.querySelector<HTMLSelectElement>("#albumSelect")!;
const trackSelect = document.querySelector<HTMLSelectElement>("#trackSelect")!;
const message = document.querySelector<HTMLDivElement>("#message")!;
const trackLabel = document.querySelector<HTMLElement>("#trackLabel")!;
const albumLabel = document.querySelector<HTMLElement>("#albumLabel")!;
const artistLabel = document.querySelector<HTMLElement>("#artistLabel")!;
const artwork = document.querySelector<HTMLElement>("#artwork")!;
const youtube = document.querySelector<HTMLDivElement>("#youtube")!;
const portraitYoutube = document.querySelector<HTMLDivElement>("#portraitYoutube")!;
const network = document.querySelector<HTMLElement>("#network")!;
const artistList = document.querySelector<HTMLDivElement>("#artistList")!;
const alphabet = document.querySelector<HTMLDivElement>("#alphabet")!;
const panel = document.querySelector<HTMLElement>("#panel")!;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}
function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "artist";
}
function entryName(entry: CatalogEntry): string {
  return entry.artist ?? entry.title ?? entry.slug ?? "Unknown artist";
}
function entrySlug(entry: CatalogEntry): string {
  return entry.slug ?? slugify(entryName(entry));
}
function setMessage(text: string): void { message.textContent = text; }
async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not fetch ${url}: HTTP ${response.status}`);
  return response.json() as Promise<T>;
}
function repositoryFileUrl(file: string): string {
  if (!file || file.startsWith("/") || file.includes("\\") || file.split("/").includes("..")) throw new Error("Manifest contains an invalid cartridge path.");
  return `${RAW_BASE}${file}`;
}
function currentAlbum(): Album { return cartridge.albums[albumIndex]; }
function currentTrack(): Track { return currentAlbum().tracks[trackIndex]; }

function updateNow(): void {
  const album = currentAlbum();
  const track = currentTrack();
  trackLabel.textContent = track.title;
  albumLabel.textContent = album.album_title;
  artistLabel.textContent = track.artist ?? album.artist ?? cartridge.artist;
  artwork.textContent = "♬";
  artwork.style.backgroundImage = "";
  const url = track.artwork_url ?? album.cover_url ?? album.artwork_url;
  if (url) artwork.style.backgroundImage = `url("${url}")`;
  else lookupArtwork(artistLabel.textContent, album.album_title).then((found) => {
    if (found && currentTrack() === track) artwork.style.backgroundImage = `url("${found}")`;
  }).catch(() => undefined);
  youtube.classList.remove("visible");
  portraitYoutube.classList.remove("visible");
  youtube.innerHTML = "";
  portraitYoutube.innerHTML = "";
}

function populate(): void {
  albumSelect.innerHTML = cartridge.albums.map((album, index) => `<option value="${index}">${escapeHtml(album.album_title)}</option>`).join("");
  albumSelect.value = String(albumIndex);
  populateTracks();
  updateNow();
}
function populateTracks(): void {
  trackSelect.innerHTML = currentAlbum().tracks.map((track, index) => `<option value="${index}">${track.track_number ?? index + 1}. ${escapeHtml(track.title)}</option>`).join("");
  trackSelect.value = String(trackIndex);
}
function loadCartridge(value: ArtistCartridge, entry?: CatalogEntry): void {
  if (typeof value.artist !== "string" || !Array.isArray(value.albums) || value.albums.length === 0) throw new Error("Cartridge needs an artist and non-empty albums array.");
  const normalized = { ...value, slug: value.slug || slugify(value.artist) };
  cartridge = normalized;
  albumIndex = 0;
  trackIndex = 0;
  const currentEntry = entry ?? { artist: normalized.artist, slug: normalized.slug, file: "" };
  expandedSlug = normalized.slug;
  artistCache.set(normalized.slug, normalized);
  if (entry?.file === "") {
    entries = entries.filter((item) => entrySlug(item) !== normalized.slug);
    entries.push(currentEntry);
    entries.sort((a, b) => entryName(a).localeCompare(entryName(b)));
  }
  populate();
  renderBrowser();
}

function renderAlphabet(): void {
  const letters = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  alphabet.innerHTML = letters.map((letter) => `<button data-letter="${letter}">${letter}</button>`).join("");
}
function renderBrowser(): void {
  const sorted = [...entries].sort((a, b) => entryName(a).localeCompare(entryName(b)));
  const groups = new Map<string, CatalogEntry[]>();
  for (const entry of sorted) {
    const letter = /^[A-Z]/i.test(entryName(entry)) ? entryName(entry)[0].toUpperCase() : "#";
    const group = groups.get(letter) ?? [];
    group.push(entry);
    groups.set(letter, group);
  }
  artistList.innerHTML = [...groups.entries()].map(([letter, group]) => `
    <section class="letter-group" id="letter-${letter}">
      <h2>${letter}</h2>
      ${group.map((entry) => renderArtist(entry)).join("")}
    </section>`).join("");
}
function renderArtist(entry: CatalogEntry): string {
  const slug = entrySlug(entry);
  const name = entryName(entry);
  const loaded = artistCache.get(slug);
  const expanded = expandedSlug === slug && Boolean(loaded);
  const banner = expanded ? `
    <div class="artist-banner"><div><span>Artist library</span><strong>${escapeHtml(name)}</strong></div><button class="shuffle-button" data-shuffle="${slug}">${shuffleActive && expandedSlug === slug ? "■ Stop shuffle" : "▶ Shuffle"}</button></div>` : "";
  const albums = expanded ? loaded!.albums.map((album, albumIndexValue) => `
    <div class="album"><h3>${escapeHtml(album.album_title)}</h3>
      ${album.tracks.map((track, trackIndexValue) => `<button class="track" data-album="${albumIndexValue}" data-track="${trackIndexValue}" data-slug="${slug}">${track.track_number ?? trackIndexValue + 1}. ${escapeHtml(track.title)}</button>`).join("")}
    </div>`).join("") : "";
  return `<article class="artist ${expanded ? "expanded" : ""}">
    <button class="artist-row" data-artist="${slug}"><span>${escapeHtml(name)}</span><span>${expanded ? "−" : "＋"}</span></button>
    ${banner}${albums}
  </article>`;
}

async function loadArtist(entry: CatalogEntry): Promise<void> {
  const slug = entrySlug(entry);
  if (expandedSlug === slug) {
    expandedSlug = "";
    renderBrowser();
    return;
  }
  expandedSlug = slug;
  let value = artistCache.get(slug);
  if (!value && entry.file) {
    setMessage(`Loading ${entryName(entry)}...`);
    try {
      value = await fetchJson<ArtistCartridge>(repositoryFileUrl(entry.file));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load artist.");
      expandedSlug = "";
      renderBrowser();
      return;
    }
  }
  if (!value) {
    setMessage("This artist is not loaded.");
    expandedSlug = "";
    renderBrowser();
    return;
  }
  cartridge = value;
  albumIndex = 0;
  trackIndex = 0;
  artistCache.set(slug, value);
  populate();
  setMessage(`Loaded ${entryName(entry)}.`);
  renderBrowser();
}

async function loadRepositoryCatalog(): Promise<void> {
  try {
    let catalog: Catalog;
    try { catalog = await fetchJson<Catalog>(MANIFEST_URL); }
    catch { catalog = await fetchJson<Catalog>(LEGACY_CATALOG_URL); }
    const found = catalog.artists ?? catalog.cartridges;
    if (!Array.isArray(found)) throw new Error("Repository manifest needs an artists array.");
    entries = found;
    entries.sort((a, b) => entryName(a).localeCompare(entryName(b)));
    renderAlphabet();
    renderBrowser();
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Could not load repository manifest.");
    renderAlphabet();
    renderBrowser();
  }
}

function directSources(track: Track): string[] {
  return [track.direct_audio, ...(track.audio_fallbacks ?? [])].filter((value): value is string => Boolean(value));
}
async function playDirect(track: Track): Promise<boolean> {
  for (const source of directSources(track)) {
    const cached = await isCached(source);
    const audio = currentAudio ?? new Audio();
    audio.src = source;
    audio.onended = () => { if (shuffleActive) playShuffleNext(); };
    try {
      await audio.play();
      currentAudio = audio;
      setMessage(cached ? "Playing cached direct audio." : "Playing direct audio.");
      return true;
    } catch { continue; }
  }
  return false;
}
function playYoutube(track: Track): void {
  if (!track.youtube_id) {
    setMessage("No playable source for this track.");
    return;
  }
  const iframe = `<iframe src="https://www.youtube-nocookie.com/embed/${track.youtube_id}?autoplay=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  youtube.classList.add("visible");
  portraitYoutube.classList.add("visible");
  youtube.innerHTML = iframe;
  portraitYoutube.innerHTML = iframe;
  setMessage("Playing visible YouTube embed.");
}
async function play(): Promise<void> {
  const track = currentTrack();
  if (currentAudio && !currentAudio.paused) currentAudio.pause();
  if (await playDirect(track)) return;
  playYoutube(track);
}
function stopShuffle(): void {
  shuffleActive = false;
  shuffleQueue = [];
  shuffleQueueIndex = 0;
  if (currentAudio && !currentAudio.paused) currentAudio.pause();
  renderBrowser();
}
function playShuffleNext(): void {
  if (!shuffleActive || shuffleQueueIndex >= shuffleQueue.length) return;
  const item = shuffleQueue[shuffleQueueIndex++];
  albumIndex = item.albumIndex;
  trackIndex = item.trackIndex;
  albumSelect.value = String(albumIndex);
  populateTracks();
  trackSelect.value = String(trackIndex);
  updateNow();
  void play();
}
function toggleShuffle(): void {
  if (shuffleActive) {
    stopShuffle();
    return;
  }
  const value = artistCache.get(expandedSlug);
  if (!value) return;
  shuffleQueue = value.albums.flatMap((album, albumIndexValue) => album.tracks.map((_, trackIndexValue) => ({ albumIndex: albumIndexValue, trackIndex: trackIndexValue })));
  for (let index = shuffleQueue.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffleQueue[index], shuffleQueue[randomIndex]] = [shuffleQueue[randomIndex], shuffleQueue[index]];
  }
  shuffleQueueIndex = 0;
  shuffleActive = true;
  renderBrowser();
  playShuffleNext();
}
function selectTrack(album: number, track: number): void {
  stopShuffle();
  albumIndex = album;
  trackIndex = track;
  albumSelect.value = String(albumIndex);
  populateTracks();
  trackSelect.value = String(trackIndex);
  updateNow();
  void play();
}
function nextTrack(): void {
  stopShuffle();
  const album = currentAlbum();
  if (trackIndex < album.tracks.length - 1) trackIndex++;
  else if (albumIndex < cartridge.albums.length - 1) { albumIndex++; trackIndex = 0; }
  else { albumIndex = 0; trackIndex = 0; }
  albumSelect.value = String(albumIndex); populateTracks(); trackSelect.value = String(trackIndex); updateNow();
}
function previousTrack(): void {
  stopShuffle();
  if (trackIndex > 0) trackIndex--;
  else if (albumIndex > 0) { albumIndex--; trackIndex = currentAlbum().tracks.length - 1; }
  albumSelect.value = String(albumIndex); populateTracks(); trackSelect.value = String(trackIndex); updateNow();
}

artistList.addEventListener("click", (event) => {
  const target = (event.target as HTMLElement).closest<HTMLElement>("button");
  if (!target) return;
  if (target.dataset.artist) void loadArtist(entries.find((entry) => entrySlug(entry) === target.dataset.artist)!);
  if (target.dataset.shuffle) toggleShuffle();
  if (target.dataset.album && target.dataset.track && target.dataset.slug) selectTrack(Number(target.dataset.album), Number(target.dataset.track));
});
alphabet.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!button) return;
  document.querySelector(`#letter-${button.dataset.letter}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
});
document.querySelector("#wheel")!.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "next") nextTrack();
  if (action === "prev") previousTrack();
  if (action === "playpause" || action === "select") void play();
  if (action === "menu") panel.classList.toggle("open");
});
document.querySelector("#utilityButton")!.addEventListener("click", () => panel.classList.add("open"));
document.querySelector("#closePanel")!.addEventListener("click", () => panel.classList.remove("open"));
document.querySelector("#playButton")!.addEventListener("click", () => void play());
albumSelect.addEventListener("change", () => { albumIndex = Number(albumSelect.value); trackIndex = 0; populateTracks(); trackSelect.value = "0"; updateNow(); });
trackSelect.addEventListener("change", () => { trackIndex = Number(trackSelect.value); updateNow(); });
document.querySelector<HTMLInputElement>("#file")!.addEventListener("change", async (event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    const value = JSON.parse(await file.text()) as ArtistCartridge;
    loadCartridge(value, { artist: value.artist, slug: value.slug || slugify(value.artist), file: "" });
    setMessage(`Loaded ${file.name}.`);
  } catch (error) { setMessage(error instanceof Error ? error.message : "Could not load JSON."); }
});
document.querySelector("#loadJson")!.addEventListener("click", () => {
  try {
    const value = JSON.parse(document.querySelector<HTMLTextAreaElement>("#json")!.value) as ArtistCartridge;
    loadCartridge(value, { artist: value.artist, slug: value.slug || slugify(value.artist), file: "" });
    setMessage("Loaded pasted JSON.");
  } catch (error) { setMessage(error instanceof Error ? error.message : "Invalid JSON."); }
});
document.querySelector("#cacheAlbum")!.addEventListener("click", async () => {
  const urls = currentAlbum().tracks.flatMap(directSources);
  if (!urls.length) { setMessage("This album has no direct audio URLs."); return; }
  try { await cacheCurrentAlbum(urls); setMessage(`Cached ${urls.length} direct audio source(s).`); }
  catch (error) { setMessage(error instanceof Error ? error.message : "Cache failed."); }
});
document.querySelector("#clearCache")!.addEventListener("click", async () => {
  await clearAudioCache();
  setMessage("Audio cache cleared.");
});
function updateNetwork(): void { network.textContent = navigator.onLine ? "online" : "offline"; }
window.addEventListener("online", updateNetwork);
window.addEventListener("offline", updateNetwork);
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined));

renderAlphabet();
populate();
updateNetwork();
void loadRepositoryCatalog();
