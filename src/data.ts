import type { ArtistCartridge } from "./types";

export const demoCartridge: ArtistCartridge = {
  artist: "Demo Artist",
  slug: "demo-artist",
  updated_at: "2026-12-28",
  albums: [
    {
      album_title: "Demo Album",
      album_id: "demo-album",
      cover_url: undefined,
      tracks: [
        {
          track_number: 1,
          title: "Demo track",
          artist: "Demo Artist",
          album: "Demo Album",
          youtube_id: "dQw4w9WgXcQ",
          duration_sec: 213
        }
      ]
    }
  ]
};
