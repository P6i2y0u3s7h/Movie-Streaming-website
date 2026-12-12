// TMDB Movie Types
export interface Movie {
  id: number;
  title: string;
  name?: string; // for TV shows
  original_title?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids: number[];
  genres?: Genre[];
  popularity: number;
  adult: boolean;
  original_language: string;
  media_type?: 'movie' | 'tv' | 'person';
  runtime?: number;
  number_of_seasons?: number;
  number_of_episodes?: number;
  status?: string;
  tagline?: string;
  budget?: number;
  revenue?: number;
  production_companies?: ProductionCompany[];
  production_countries?: ProductionCountry[];
  spoken_languages?: SpokenLanguage[];
  homepage?: string;
  imdb_id?: string;
  belongs_to_collection?: Collection | null;
  videos?: { results: Video[] };
  images?: { backdrops: Image[]; posters: Image[]; logos: Image[] };
  credits?: Credits;
  similar?: { results: Movie[] };
  recommendations?: { results: Movie[] };
  external_ids?: ExternalIds;
  watch_providers?: WatchProviders;
  content_ratings?: { results: ContentRating[] };
  keywords?: { keywords: Keyword[] };
}

export interface Genre {
  id: number;
  name: string;
}

export interface ProductionCompany {
  id: number;
  name: string;
  logo_path: string | null;
  origin_country: string;
}

export interface ProductionCountry {
  iso_3166_1: string;
  name: string;
}

export interface SpokenLanguage {
  english_name: string;
  iso_639_1: string;
  name: string;
}

export interface Collection {
  id: number;
  name: string;
  poster_path: string | null;
  backdrop_path: string | null;
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  size: number;
  type: string;
  official: boolean;
  published_at: string;
}

export interface Image {
  aspect_ratio: number;
  file_path: string;
  height: number;
  width: number;
  vote_average: number;
  vote_count: number;
}

export interface Credits {
  cast: CastMember[];
  crew: CrewMember[];
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
  known_for_department: string;
  credit_id: string;
}

export interface CrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
  credit_id: string;
}

export interface ExternalIds {
  imdb_id: string | null;
  facebook_id: string | null;
  instagram_id: string | null;
  twitter_id: string | null;
}

export interface WatchProviders {
  results: Record<string, {
    link: string;
    flatrate?: WatchProvider[];
    rent?: WatchProvider[];
    buy?: WatchProvider[];
  }>;
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface ContentRating {
  iso_3166_1: string;
  rating: string;
}

export interface Keyword {
  id: number;
  name: string;
}

// Person Types
export interface Person {
  id: number;
  name: string;
  profile_path: string | null;
  known_for_department: string;
  known_for: Movie[];
  popularity: number;
  biography?: string;
  birthday?: string;
  deathday?: string | null;
  place_of_birth?: string;
  gender?: number;
  also_known_as?: string[];
  homepage?: string | null;
  imdb_id?: string;
}

// API Response Types
export interface TMDBResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface SearchResult {
  movies: Movie[];
  tvShows: Movie[];
  people: Person[];
  totalMovies: number;
  totalTv: number;
  totalPeople: number;
}

// Firebase / User Types
export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  avatar: string;
  createdAt: Date | string;
  subscription?: 'free' | 'basic' | 'standard' | 'premium';
}

// Multiple Profiles System
export interface Profile {
  profileId: string;
  name: string;
  avatar: string;
  isKidsProfile: boolean;
  language: string;
  createdAt: any;
}

export interface FavoriteItem {
  id: string;
  uid: string;
  profileId?: string;
  movieId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  vote_average: number;
  release_date?: string;
  addedAt: Date | string;
}

export interface WatchHistoryItem {
  id: string;
  uid: string;
  profileId?: string;
  movieId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  progress: number; // 0-100 percentage
  duration?: number; // seconds
  completed?: boolean;
  watchedAt: Date | string;
}

export interface ContinueWatchingItem {
  id: string;
  uid: string;
  profileId?: string;
  movieId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  currentTime: number; // seconds
  duration: number; // seconds
  lastWatched: Date | string;
}

export interface UserProfileDoc {
  uid: string;
  profileName: string;
  avatar: string;
  isKids?: boolean;
}

// UI Types
export interface NavLink {
  label: string;
  path: string;
}

export interface GenreRow {
  title: string;
  endpoint: string;
  genre?: number;
}

export interface ToastOptions {
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

export type MediaType = 'movie' | 'tv';

export interface FilterOptions {
  genre?: number;
  year?: number;
  minRating?: number;
  sortBy?: string;
  language?: string;
}
