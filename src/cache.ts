const AUDIO_CACHE = "infinite-ipod-audio-v1";

export async function cacheAudio(url: string): Promise<void> {
  const cache = await caches.open(AUDIO_CACHE);
  let response: Response;
  try {
    response = await fetch(url, { mode: "cors" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch {
    response = await fetch(url, { mode: "no-cors" });
  }
  await cache.put(url, response);
}

export async function isCached(url: string): Promise<boolean> {
  return Boolean(await (await caches.open(AUDIO_CACHE)).match(url));
}

export async function clearAudioCache(): Promise<void> {
  await caches.delete(AUDIO_CACHE);
}

export async function cacheCurrentAlbum(urls: string[]): Promise<void> {
  for (const url of urls) {
    await cacheAudio(url);
  }
}
