async function fromItunes(artist: string, album: string): Promise<string | null> {
  const term = encodeURIComponent(`${artist} ${album}`);
  const r = await fetch(`https://itunes.apple.com/search?term=${term}&entity=album&limit=1`);
  if (!r.ok) return null;
  const data = (await r.json()) as { results?: Array<{ artworkUrl100?: string }> };
  const url = data.results?.[0]?.artworkUrl100;
  return url ? url.replace(/100x100(?:bb)?/, "600x600") : null;
}

async function fromMusicBrainz(artist: string, album: string): Promise<string | null> {
  const query = encodeURIComponent(`release:"${album}" AND artist:"${artist}"`);
  const r = await fetch(
    `https://musicbrainz.org/ws/2/release/?query=${query}&limit=1&fmt=json`,
    { headers: { "User-Agent": "InfiniteIPod/1.0 (https://github.com/autonom-no-y/ipod-json)" } }
  );
  if (!r.ok) return null;
  const data = (await r.json()) as { releases?: Array<{ id?: string }> };
  const mbid = data.releases?.[0]?.id;
  if (!mbid) return null;
  const art = await fetch(`https://coverartarchive.org/release/${mbid}/front-500`);
  return art.ok ? art.url : null;
}

export async function lookupArtwork(artist: string, album: string): Promise<string | null> {
  const iTunes = await fromItunes(artist, album).catch(() => null);
  if (iTunes) return iTunes;
  return fromMusicBrainz(artist, album).catch(() => null);
}
