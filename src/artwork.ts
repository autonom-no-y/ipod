export async function lookupArtwork(artist: string, album: string): Promise<string | null> {
  const term = encodeURIComponent(`${artist} ${album}`);
  const r = await fetch(`https://itunes.apple.com/search?term=${term}&entity=album&limit=1`);
  if (!r.ok) return null;
  const data = (await r.json()) as { results?: Array<{ artworkUrl100?: string }> };
  const url = data.results?.[0]?.artworkUrl100;
  return url ? url.replace(/100x100(?:bb)?/, "600x600") : null;
}
