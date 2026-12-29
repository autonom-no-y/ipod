export interface Track {
  track_number?: number;
  title: string;
  artist?: string;
  album?: string;
  youtube_id?: string;
  url?: string;
  duration_sec?: number;
  direct_audio?: string;
  audio_fallbacks?: string[];
  artwork_url?: string;
}

export interface Album {
  album_title: string;
  album_id?: string;
  artist?: string;
  cover_url?: string;
  artwork_url?: string;
  tracks: Track[];
}

export interface ArtistCartridge {
  artist: string;
  slug: string;
  updated_at?: string;
  albums: Album[];
}
