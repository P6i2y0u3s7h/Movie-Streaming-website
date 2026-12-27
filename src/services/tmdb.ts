import axios, { type AxiosRequestConfig } from 'axios';
import type { Movie, TMDBResponse, Person, Video } from '../types';
import { getNetworkProfile } from '../utils/network';

const cleanEnv = (value: string | undefined): string =>
  (value ?? '').trim().replace(/^["']|["']$/g, '');

const BASE_URL = cleanEnv(import.meta.env.VITE_TMDB_BASE_URL) || 'https://api.themoviedb.org/3';
const API_KEY = cleanEnv(import.meta.env.VITE_TMDB_API_KEY);
export const IMAGE_BASE = cleanEnv(import.meta.env.VITE_TMDB_IMAGE_BASE) || 'https://image.tmdb.org/t/p';
export const hasTmdbApiKey = Boolean(API_KEY);

const tmdb = axios.create({
  baseURL: BASE_URL,
  timeout: 12000,
  params: { api_key: API_KEY, language: 'en-US' },
});

tmdb.interceptors.request.use((config) => {
  if (!API_KEY) {
    return Promise.reject(new Error('TMDB_API_KEY_MISSING'));
  }
  return config;
});

// ===== In-Memory Response Cache, Deduplication & Retry =====
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_CACHE_ENTRIES = 150;
const responseCache = new Map<string, { data: unknown; expiresAt: number }>();
const inFlightGets = new Map<string, Promise<unknown>>();

export const clearTmdbCache = () => {
  responseCache.clear();
  inFlightGets.clear();
};

const buildCacheKey = (url: string, params?: Record<string, unknown>): string => {
  if (!params) return url;
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${String(params[k])}`)
    .join('&');
  return sorted ? `${url}?${sorted}` : url;
};

const isRetryableError = (err: unknown): boolean => {
  if (!axios.isAxiosError(err)) return false;
  if (err.code === 'ERR_CANCELED') return false;
  const status = err.response?.status;
  if (!status) return true; // network timeout / offline transient
  return status === 429 || (status >= 500 && status <= 599);
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const cachedGet = async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const signal = config?.signal;
  const key = buildCacheKey(url, config?.params as Record<string, unknown> | undefined);

  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data as T;
  }

  if (!signal) {
    const existing = inFlightGets.get(key);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const executeWithRetry = async (): Promise<T> => {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= 2; attempt++) {
      if (signal?.aborted) {
        throw new axios.CanceledError('Request canceled');
      }
      try {
        const res = await tmdb.get<T>(url, config);
        if (responseCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = responseCache.keys().next().value;
          if (oldestKey) responseCache.delete(oldestKey);
        }
        responseCache.set(key, {
          data: res.data,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
        return res.data;
      } catch (err) {
        lastErr = err;
        if (attempt < 2 && isRetryableError(err) && !signal?.aborted) {
          await sleep(450 * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
    throw lastErr;
  };

  const promise = executeWithRetry().finally(() => {
    if (!signal) {
      inFlightGets.delete(key);
    }
  });

  if (!signal) {
    inFlightGets.set(key, promise);
  }

  return promise;
};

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

// ===== Image Helpers (Network-Aware & Low-Res Placeholders) =====
export const getPosterUrl = (path: string | null, size?: string): string => {
  if (!path) return 'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image';
  const resolvedSize = size && size !== 'auto' ? size : getNetworkProfile().posterSize;
  return `${IMAGE_BASE}/${resolvedSize}${path}`;
};

export const getPosterPlaceholderUrl = (path: string | null): string | null => {
  if (!path) return null;
  return `${IMAGE_BASE}/w92${path}`;
};

export const getBackdropUrl = (path: string | null, size?: string): string => {
  if (!path) return 'https://via.placeholder.com/1280x720/1A1A2E/E50914?text=No+Image';
  const network = getNetworkProfile();
  let resolvedSize = size && size !== 'auto' ? size : network.backdropSize;
  if (network.isSlowConnection && resolvedSize === 'original') {
    resolvedSize = network.backdropSize;
  } else if (resolvedSize === 'original') {
    resolvedSize = 'w1280';
  }
  return `${IMAGE_BASE}/${resolvedSize}${path}`;
};

export const getBackdropPlaceholderUrl = (path: string | null): string | null => {
  if (!path) return null;
  return `${IMAGE_BASE}/w300${path}`;
};

export const getProfileUrl = (path: string | null, size = 'w185'): string => {
  if (!path) return 'https://api.dicebear.com/7.x/personas/svg?seed=unknown';
  return `${IMAGE_BASE}/${size}${path}`;
};

// ===== Trending =====
export const getTrending = (mediaType: 'movie' | 'tv' | 'all' = 'all', timeWindow: 'day' | 'week' = 'week') =>
  cachedGet<TMDBResponse<Movie>>(`/trending/${mediaType}/${timeWindow}`);

// ===== Movies =====
export const getPopularMovies = (page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/movie/popular', { params: { page } });

export const getTopRatedMovies = (page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/movie/top_rated', { params: { page } });

export const getUpcomingMovies = (page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/movie/upcoming', { params: { page } });

export const getNowPlayingMovies = (page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/movie/now_playing', { params: { page } });

export const getMoviesByGenre = (genreId: number, page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/discover/movie', {
    params: { with_genres: genreId, sort_by: 'popularity.desc', page }
  });

export const getMovieDetails = (id: number) =>
  cachedGet<Movie>(`/movie/${id}`, {
    params: {
      append_to_response: 'videos,images,credits,similar,recommendations,external_ids,keywords,watch/providers'
    }
  });

export const discoverMovies = (params: Record<string, unknown>) =>
  cachedGet<TMDBResponse<Movie>>('/discover/movie', { params });

// ===== TV Shows =====
export const getPopularTV = (page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/tv/popular', { params: { page } });

export const getTopRatedTV = (page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/tv/top_rated', { params: { page } });

export const getAiringToday = (page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/tv/airing_today', { params: { page } });

export const getTVsByGenre = (genreId: number, page = 1) =>
  cachedGet<TMDBResponse<Movie>>('/discover/tv', {
    params: { with_genres: genreId, sort_by: 'popularity.desc', page }
  });

export const getTVDetails = (id: number) =>
  cachedGet<Movie>(`/tv/${id}`, {
    params: {
      append_to_response: 'videos,images,credits,similar,recommendations,external_ids,keywords,watch/providers,content_ratings'
    }
  });

// ===== Search =====
export const searchMulti = (query: string, page = 1, signal?: AbortSignal) =>
  cachedGet<TMDBResponse<Movie & { media_type: 'movie' | 'tv' | 'person' }>>('/search/multi', {
    params: { query, page, include_adult: false },
    signal,
  });

export const searchMovies = (query: string, page = 1, signal?: AbortSignal) =>
  cachedGet<TMDBResponse<Movie>>('/search/movie', {
    params: { query, page },
    signal,
  });

export const searchTV = (query: string, page = 1, signal?: AbortSignal) =>
  cachedGet<TMDBResponse<Movie>>('/search/tv', {
    params: { query, page },
    signal,
  });

export const searchPeople = (query: string, page = 1, signal?: AbortSignal) =>
  cachedGet<TMDBResponse<Person>>('/search/person', {
    params: { query, page },
    signal,
  });

// ===== Genres =====
export const getMovieGenres = () =>
  cachedGet<{ genres: { id: number; name: string }[] }>('/genre/movie/list');

export const getTVGenres = () =>
  cachedGet<{ genres: { id: number; name: string }[] }>('/genre/tv/list');

// ===== Person =====
export const getPersonDetails = (id: number) =>
  cachedGet<Person>(`/person/${id}`, {
    params: { append_to_response: 'combined_credits,external_ids,images' }
  });

// ===== Videos =====
export const getMovieVideos = (id: number) =>
  cachedGet<{ results: Video[] }>(`/movie/${id}/videos`);

export const getTVVideos = (id: number) =>
  cachedGet<{ results: Video[] }>(`/tv/${id}/videos`);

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

