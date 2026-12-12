import axios from 'axios';
import type { Movie, TMDBResponse, Person, Video } from '../types';

const cleanEnv = (value: string | undefined): string =>
  (value ?? '').trim().replace(/^["']|["']$/g, '');

const BASE_URL = cleanEnv(import.meta.env.VITE_TMDB_BASE_URL) || 'https://api.themoviedb.org/3';
const API_KEY = cleanEnv(import.meta.env.VITE_TMDB_API_KEY);
export const IMAGE_BASE = cleanEnv(import.meta.env.VITE_TMDB_IMAGE_BASE) || 'https://image.tmdb.org/t/p';
export const hasTmdbApiKey = Boolean(API_KEY);

const tmdb = axios.create({
  baseURL: BASE_URL,
  params: { api_key: API_KEY, language: 'en-US' },
});

tmdb.interceptors.request.use((config) => {
  if (!API_KEY) {
    return Promise.reject(new Error('TMDB_API_KEY_MISSING'));
  }
  return config;
});

export const formatTmdbError = (err: unknown): string => {
  if (!hasTmdbApiKey || (err instanceof Error && err.message === 'TMDB_API_KEY_MISSING')) {
    return 'TMDB API key is missing. Add VITE_TMDB_API_KEY to Vercel Environment Variables and redeploy.';
  }

  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    if (status === 401) {
      return 'TMDB API authentication failed (401). Check VITE_TMDB_API_KEY in Vercel Environment Variables.';
    }
    if (status === 403) {
      return 'TMDB API access denied (403). Please verify your TMDB API key.';
    }
    if (status === 429) {
      return 'TMDB API rate limit reached (429). Please wait a moment and refresh.';
    }
    if (status) {
      return `TMDB API error (${status}). Unable to load titles right now.`;
    }
    if (err.code === 'ERR_NETWORK' || !err.response) {
      return 'Network error: unable to reach TMDB. Check your connection and try again.';
    }
  }

  return 'Unable to load titles from TMDB right now.';
};

// ===== Image Helpers =====
export const getPosterUrl = (path: string | null, size = 'w500'): string => {
  if (!path) return 'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image';
  return `${IMAGE_BASE}/${size}${path}`;
};

export const getBackdropUrl = (path: string | null, size = 'w1280'): string => {
  if (!path) return 'https://via.placeholder.com/1280x720/1A1A2E/E50914?text=No+Image';
  return `${IMAGE_BASE}/${size}${path}`;
};

export const getProfileUrl = (path: string | null, size = 'w185'): string => {
  if (!path) return 'https://api.dicebear.com/7.x/personas/svg?seed=unknown';
  return `${IMAGE_BASE}/${size}${path}`;
};

// ===== Trending =====
export const getTrending = (mediaType: 'movie' | 'tv' | 'all' = 'all', timeWindow: 'day' | 'week' = 'week') =>
  tmdb.get<TMDBResponse<Movie>>(`/trending/${mediaType}/${timeWindow}`).then(r => r.data);

// ===== Movies =====
export const getPopularMovies = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/movie/popular', { params: { page } }).then(r => r.data);

export const getTopRatedMovies = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/movie/top_rated', { params: { page } }).then(r => r.data);

export const getUpcomingMovies = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/movie/upcoming', { params: { page } }).then(r => r.data);

export const getNowPlayingMovies = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/movie/now_playing', { params: { page } }).then(r => r.data);

export const getMoviesByGenre = (genreId: number, page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/discover/movie', {
    params: { with_genres: genreId, sort_by: 'popularity.desc', page }
  }).then(r => r.data);

export const getMovieDetails = (id: number) =>
  tmdb.get<Movie>(`/movie/${id}`, {
    params: {
      append_to_response: 'videos,images,credits,similar,recommendations,external_ids,keywords,watch/providers'
    }
  }).then(r => r.data);

export const discoverMovies = (params: Record<string, unknown>) =>
  tmdb.get<TMDBResponse<Movie>>('/discover/movie', { params }).then(r => r.data);

// ===== TV Shows =====
export const getPopularTV = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/tv/popular', { params: { page } }).then(r => r.data);

export const getTopRatedTV = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/tv/top_rated', { params: { page } }).then(r => r.data);

export const getAiringToday = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/tv/airing_today', { params: { page } }).then(r => r.data);

export const getTVsByGenre = (genreId: number, page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/discover/tv', {
    params: { with_genres: genreId, sort_by: 'popularity.desc', page }
  }).then(r => r.data);

export const getTVDetails = (id: number) =>
  tmdb.get<Movie>(`/tv/${id}`, {
    params: {
      append_to_response: 'videos,images,credits,similar,recommendations,external_ids,keywords,watch/providers,content_ratings'
    }
  }).then(r => r.data);

// ===== Search =====
export const searchMulti = (query: string, page = 1, signal?: AbortSignal) =>
  tmdb.get<TMDBResponse<Movie & { media_type: 'movie' | 'tv' | 'person' }>>('/search/multi', {
    params: { query, page, include_adult: false },
    signal,
  }).then(r => r.data);

export const searchMovies = (query: string, page = 1, signal?: AbortSignal) =>
  tmdb.get<TMDBResponse<Movie>>('/search/movie', {
    params: { query, page },
    signal,
  }).then(r => r.data);

export const searchTV = (query: string, page = 1, signal?: AbortSignal) =>
  tmdb.get<TMDBResponse<Movie>>('/search/tv', {
    params: { query, page },
    signal,
  }).then(r => r.data);

export const searchPeople = (query: string, page = 1, signal?: AbortSignal) =>
  tmdb.get<TMDBResponse<Person>>('/search/person', {
    params: { query, page },
    signal,
  }).then(r => r.data);

// ===== Genres =====
export const getMovieGenres = () =>
  tmdb.get<{ genres: { id: number; name: string }[] }>('/genre/movie/list').then(r => r.data);

export const getTVGenres = () =>
  tmdb.get<{ genres: { id: number; name: string }[] }>('/genre/tv/list').then(r => r.data);

// ===== Person =====
export const getPersonDetails = (id: number) =>
  tmdb.get<Person>(`/person/${id}`, {
    params: { append_to_response: 'combined_credits,external_ids,images' }
  }).then(r => r.data);

// ===== Videos =====
export const getMovieVideos = (id: number) =>
  tmdb.get<{ results: Video[] }>(`/movie/${id}/videos`).then(r => r.data);

export const getTVVideos = (id: number) =>
  tmdb.get<{ results: Video[] }>(`/tv/${id}/videos`).then(r => r.data);

// ===== Utility =====
export const getTrailer = (videos: Video[]): Video | undefined => {
  if (!videos || !Array.isArray(videos)) return undefined;
  return (
    videos.find(v => v.type === 'Trailer' && v.site === 'YouTube' && v.official) ||
    videos.find(v => v.type === 'Trailer' && v.site === 'YouTube') ||
    videos.find(v => v.type === 'Teaser' && v.site === 'YouTube') ||
    videos.find(v => v.site === 'YouTube')
  );
};

// ===== Recommendations & Kids =====
export const getMovieRecommendations = (id: number, page = 1) =>
  tmdb.get<TMDBResponse<Movie>>(`/movie/${id}/recommendations`, { params: { page } }).then(r => r.data);

export const getTVRecommendations = (id: number, page = 1) =>
  tmdb.get<TMDBResponse<Movie>>(`/tv/${id}/recommendations`, { params: { page } }).then(r => r.data);

export const getMovieSimilar = (id: number, page = 1) =>
  tmdb.get<TMDBResponse<Movie>>(`/movie/${id}/similar`, { params: { page } }).then(r => r.data);

export const getTVSimilar = (id: number, page = 1) =>
  tmdb.get<TMDBResponse<Movie>>(`/tv/${id}/similar`, { params: { page } }).then(r => r.data);

export const getKidsMovies = (page = 1) =>
  tmdb.get<TMDBResponse<Movie>>('/discover/movie', {
    params: {
      with_genres: '16,10751',
      certification_country: 'US',
      'certification.lte': 'PG',
      sort_by: 'popularity.desc',
      include_adult: false,
      page,
    }
  }).then(r => r.data);

export default tmdb;

