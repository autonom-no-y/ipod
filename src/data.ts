import type { Cartridge } from "./types";

export const demoCartridge: Cartridge = {
  cartridge_title: "Demo cartridge",
  artist: "Demo Artist",
  albums: [
    {
      album_title: "Demo Album",
      artist: "Demo Artist",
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
