import "./style.css";
import { demoCartridge } from "./data";
import { lookupArtwork } from "./artwork";
import { cacheCurrentAlbum, clearAudioCache, isCached } from "./cache";
import type { Album, Cartridge, Track } from "./types";

const REPOSITORY_CATALOG_URL =
  "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/catalog.json";
const REPOSITORY_RAW_BASE =
  "https://raw.githubusercontent.com/autonom-no-y/ipod-json/main/";

interface RepositoryCatalogEntry {
  title: string;
  artist?: string;
  file: string;
}

interface RepositoryCatalog {
  cartridges: RepositoryCatalogEntry[];
}

const app = document.querySelector<HTMLDivElement>("#app")!;
let cartridge: Cartridge = demoCartridge;
let albumIndex = 0;
let trackIndex = 0;
let currentAudio: HTMLAudioElement | null = null;

app.innerHTML = `
  <main class="shell">
    <section class="ipod">
      <div class="screen">
        <div class="status"><span>Infinite iPod</span><span id="network">online</span></div>
        <div class="screen-content">
          <div id="artwork" class="artwork">♬</div>
          <div class="now">
            <span id="albumLabel"></span>
            <strong id="trackLabel"></strong>
            <span id="artistLabel"></span>
            <button id="playButton" class="play">▶ Play</button>
          </div>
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
    <aside class="panel">
      <h1>Infinite iPod</h1>
      <p>Load a JSON cartridge, choose an album, then tap play. YouTube stays visible. Direct audio URLs can be cached offline.</p>
      <label>Load JSON cartridge <input id="file" type="file" accept=".json,application/json" /></label>
      <label>Or paste JSON <textarea id="json" rows="8" placeholder='{"albums":[...]}'></textarea></label>
      <button id="loadJson">Load pasted JSON</button>
      <label>Repository cartridge <select id="repositorySelect"><option value="">Loading catalog...</option></select></label>
      <button id="loadRepository">Load repository cartridge</button>
      <label>Album <select id="albumSelect"></select></label>
      <label>Track <select id="trackSelect"></select></label>
      <div class="actions">
        <button id="cacheAlbum">Cache direct audio album</button>
        <button id="clearCache">Clear audio cache</button>
      </div>
      <div id="message" role="status"></div>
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
const network = document.querySelector<HTMLElement>("#network")!;
const repositorySelect = document.querySelector<HTMLSelectElement>("#repositorySelect")!;

function currentAlbum(): Album {
  return cartridge.albums[albumIndex];
}

function currentTrack(): Track {
  return currentAlbum().tracks[trackIndex];
}

function setMessage(text: string): void {
  message.textContent = text;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not fetch ${url}: HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function repositoryFileUrl(file: string): string {
  if (
    !file ||
    file.startsWith("/") ||
    file.includes("\\") ||
    file.split("/").includes("..")
  ) {
    throw new Error("Catalog contains an invalid cartridge file path.");
  }
  return `${REPOSITORY_RAW_BASE}${file}`;
}

function populate(): void {
  albumSelect.innerHTML = cartridge.albums
    .map((album, index) => `<option value="${index}">${album.album_title}</option>`)
    .join("");
  albumSelect.value = String(albumIndex);
  populateTracks();
  updateNow();
}

function populateTracks(): void {
  trackSelect.innerHTML = currentAlbum().tracks
    .map((track, index) => `<option value="${index}">${track.track_number ?? index + 1}. ${track.title}</option>`)
    .join("");
  trackSelect.value = String(trackIndex);
}

function updateNow(): void {
  const album = currentAlbum();
  const track = currentTrack();
  trackLabel.textContent = track.title;
  albumLabel.textContent = album.album_title;
  artistLabel.textContent = track.artist ?? album.artist ?? cartridge.artist ?? "";
  artwork.textContent = "♬";
  artwork.style.backgroundImage = "";
  const url = track.artwork_url ?? album.artwork_url;
  if (url) {
    artwork.style.backgroundImage = `url("${url}")`;
  } else {
    lookupArtwork(artistLabel.textContent ?? "", album.album_title)
      .then((found) => {
        if (found && currentTrack() === track) {
          artwork.style.backgroundImage = `url("${found}")`;
        }
      })
      .catch(() => undefined);
  }
  youtube.classList.remove("visible");
  youtube.innerHTML = "";
}

function loadCartridge(value: Cartridge): void {
  if (!Array.isArray(value.albums) || value.albums.length === 0) {
    throw new Error("Cartridge needs a non-empty albums array.");
  }
  cartridge = value;
  albumIndex = 0;
  trackIndex = 0;
  populate();
}

async function loadRepositoryCatalog(): Promise<void> {
  try {
    const catalog = await fetchJson<RepositoryCatalog>(REPOSITORY_CATALOG_URL);
    if (!Array.isArray(catalog.cartridges)) {
      throw new Error("Repository catalog needs a cartridges array.");
    }
    repositorySelect.innerHTML = catalog.cartridges
      .map((entry, index) =>
        `<option value="${index}">${entry.title}${entry.artist ? ` — ${entry.artist}` : ""}</option>`
      )
      .join("");
    if (catalog.cartridges.length === 0) {
      repositorySelect.innerHTML = '<option value="">No repository cartridges</option>';
    }
    repositorySelect.dataset.catalog = JSON.stringify(catalog.cartridges);
  } catch (error) {
    repositorySelect.innerHTML = '<option value="">Catalog unavailable</option>';
    setMessage(error instanceof Error ? error.message : "Could not load repository catalog.");
  }
}

async function loadSelectedRepositoryCartridge(): Promise<void> {
  const entries = JSON.parse(repositorySelect.dataset.catalog ?? "[]") as RepositoryCatalogEntry[];
  const entry = entries[Number(repositorySelect.value)];
  if (!entry) {
    setMessage("Choose a repository cartridge.");
    return;
  }
  setMessage(`Loading ${entry.title}...`);
  try {
    const cartridge = await fetchJson<Cartridge>(repositoryFileUrl(entry.file));
    loadCartridge(cartridge);
    setMessage(`Loaded ${entry.title}.`);
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Could not load repository cartridge.");
  }
}

function directSources(track: Track): string[] {
  return [track.direct_audio, ...(track.audio_fallbacks ?? [])].filter(
    (value): value is string => Boolean(value)
  );
}

async function playDirect(track: Track): Promise<boolean> {
  for (const source of directSources(track)) {
    const cached = await isCached(source);
    const audio = currentAudio ?? new Audio();
    audio.src = source;
    try {
      await audio.play();
      currentAudio = audio;
      setMessage(cached ? "Playing cached direct audio." : "Playing direct audio.");
      return true;
    } catch {
      continue;
    }
  }
  return false;
}

function playYoutube(track: Track): void {
  if (!track.youtube_id) return;
  youtube.classList.add("visible");
  youtube.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${track.youtube_id}?autoplay=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  setMessage("Playing visible YouTube embed.");
}

async function play(): Promise<void> {
  const track = currentTrack();
  if (currentAudio && !currentAudio.paused) {
    currentAudio.pause();
  }
  if (await playDirect(track)) return;
  playYoutube(track);
}

function nextTrack(): void {
  const album = currentAlbum();
  if (trackIndex < album.tracks.length - 1) trackIndex += 1;
  else if (albumIndex < cartridge.albums.length - 1) {
    albumIndex += 1;
    trackIndex = 0;
  } else {
    albumIndex = 0;
    trackIndex = 0;
  }
  albumSelect.value = String(albumIndex);
  populateTracks();
  trackSelect.value = String(trackIndex);
  updateNow();
}

function previousTrack(): void {
  if (trackIndex > 0) trackIndex -= 1;
  else if (albumIndex > 0) {
    albumIndex -= 1;
    trackIndex = currentAlbum().tracks.length - 1;
  }
  albumSelect.value = String(albumIndex);
  populateTracks();
  trackSelect.value = String(trackIndex);
  updateNow();
}

document.querySelector("#wheel")!.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button");
  if (!button) return;
  const action = button.dataset.action;
  if (action === "next") nextTrack();
  if (action === "prev") previousTrack();
  if (action === "playpause" || action === "select") void play();
  if (action === "menu") {
    document.querySelector<HTMLElement>(".panel")!.classList.toggle("open");
  }
});

document.querySelector("#playButton")!.addEventListener("click", () => void play());
albumSelect.addEventListener("change", () => {
  albumIndex = Number(albumSelect.value);
  trackIndex = 0;
  populateTracks();
  trackSelect.value = "0";
  updateNow();
});
trackSelect.addEventListener("change", () => {
  trackIndex = Number(trackSelect.value);
  updateNow();
});

document.querySelector<HTMLInputElement>("#file")!.addEventListener("change", async (event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;
  try {
    loadCartridge(JSON.parse(await file.text()) as Cartridge);
    setMessage(`Loaded ${file.name}.`);
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Could not load JSON.");
  }
});

document.querySelector("#loadJson")!.addEventListener("click", () => {
  try {
    const value = JSON.parse(
      document.querySelector<HTMLTextAreaElement>("#json")!.value
    ) as Cartridge;
    loadCartridge(value);
    setMessage("Loaded pasted JSON.");
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Invalid JSON.");
  }
});

document.querySelector("#loadRepository")!.addEventListener("click", () => {
  void loadSelectedRepositoryCartridge();
});

document.querySelector("#cacheAlbum")!.addEventListener("click", async () => {
  const urls = currentAlbum().tracks.flatMap(directSources);
  if (urls.length === 0) {
    setMessage("This album has no direct audio URLs.");
    return;
  }
  setMessage("Caching direct audio...");
  try {
    await cacheCurrentAlbum(urls);
    setMessage(`Cached ${urls.length} direct audio source(s).`);
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Cache failed.");
  }
});

document.querySelector("#clearCache")!.addEventListener("click", async () => {
  await clearAudioCache();
  setMessage("Audio cache cleared.");
});

function updateNetwork(): void {
  network.textContent = navigator.onLine ? "online" : "offline";
}
window.addEventListener("online", updateNetwork);
window.addEventListener("offline", updateNetwork);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
  });
}

populate();
updateNetwork();
void loadRepositoryCatalog();
