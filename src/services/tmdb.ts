import axios, { type AxiosRequestConfig } from 'axios';
import type { Movie, TMDBResponse, Person, Video } from '../types';
import { getNetworkProfile } from '../utils/network';

const cleanEnv = (value: string | undefined): string =>
  (value ?? '').trim().replace(/^["']|["']$/g, '');

const PROXY_BASE_URL = cleanEnv(import.meta.env.VITE_TMDB_PROXY_URL) || '/api/tmdb';
const DIRECT_BASE_URL = cleanEnv(import.meta.env.VITE_TMDB_BASE_URL) || 'https://api.themoviedb.org/3';
const API_KEY = cleanEnv(import.meta.env.VITE_TMDB_API_KEY);
export const IMAGE_BASE = cleanEnv(import.meta.env.VITE_TMDB_IMAGE_BASE) || 'https://image.tmdb.org/t/p';
export const hasTmdbApiKey = Boolean(API_KEY);

const tmdb = axios.create({
  baseURL: PROXY_BASE_URL,
  timeout: 12000,
  params: API_KEY ? { api_key: API_KEY, language: 'en-US' } : { language: 'en-US' },
});

// ===== In-Memory & Persistent Response Cache, Deduplication & Retry =====
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes fresh
const STALE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours offline fallback
const MAX_CACHE_ENTRIES = 150;
const STORAGE_CACHE_KEY = 'cinevault_tmdb_cache_v1';
const MAX_STORAGE_ENTRIES = 40;

const responseCache = new Map<string, { data: unknown; expiresAt: number }>();
const inFlightGets = new Map<string, Promise<unknown>>();
let useDirectFallback = false;

const readStorageCache = (): Record<string, { data: unknown; savedAt: number }> => {
  try {
    const raw = localStorage.getItem(STORAGE_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { data: unknown; savedAt: number }>) : {};
  } catch {
    return {};
  }
};

const writeStorageEntry = (key: string, data: unknown) => {
  try {
    const store = readStorageCache();
    store[key] = { data, savedAt: Date.now() };
    const keys = Object.keys(store);
    if (keys.length > MAX_STORAGE_ENTRIES) {
      keys
        .sort((a, b) => store[a].savedAt - store[b].savedAt)
        .slice(0, keys.length - MAX_STORAGE_ENTRIES)
        .forEach((k) => delete store[k]);
    }
    localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
};

const getStaleEntry = <T>(key: string): T | null => {
  const mem = responseCache.get(key);
  if (mem) return mem.data as T;
  const store = readStorageCache();
  const entry = store[key];
  if (entry && Date.now() - entry.savedAt < STALE_TTL_MS) {
    return entry.data as T;
  }
  return null;
};

export const clearTmdbCache = () => {
  responseCache.clear();
  inFlightGets.clear();
  useDirectFallback = false;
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
        const requestConfig: AxiosRequestConfig = useDirectFallback
          ? { ...config, baseURL: DIRECT_BASE_URL }
          : { ...config };

        if (useDirectFallback && !API_KEY) {
          throw new Error('TMDB_API_KEY_MISSING');
        }

        const res = await tmdb.get<T>(url, requestConfig);
        if (responseCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKey = responseCache.keys().next().value;
          if (oldestKey) responseCache.delete(oldestKey);
        }
        responseCache.set(key, {
          data: res.data,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
        writeStorageEntry(key, res.data);
        return res.data;
      } catch (err) {
        lastErr = err;
        // If /api/tmdb proxy is unavailable (404 in static preview), switch to direct TMDB URL
        if (!useDirectFallback && axios.isAxiosError(err) && err.response?.status === 404) {
          useDirectFallback = true;
          continue;
        }
        if (attempt < 2 && isRetryableError(err) && !signal?.aborted) {
          await sleep(450 * (attempt + 1));
          continue;
        }
        break;
      }
    }

    // Return stale cached data if available when offline or temporarily unreachable
    if (!signal?.aborted) {
      const stale = getStaleEntry<T>(key);
      if (stale) {
        return stale;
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
  if (err instanceof Error && err.message === 'TMDB_API_KEY_MISSING') {
    return 'TMDB API key is missing. Add TMDB_API_KEY or VITE_TMDB_API_KEY in Vercel Environment Variables and redeploy.';
  }

  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    if (data?.error === 'TMDB_API_KEY_MISSING') {
      return 'TMDB API key is missing on server. Add TMDB_API_KEY or VITE_TMDB_API_KEY in Vercel Environment Variables and redeploy.';
    }
    const status = err.response?.status;
    if (status === 401) {
      return 'TMDB API authentication failed (401). Check your TMDB API key in Vercel Environment Variables.';
    }
    if (status === 403) {
      return 'TMDB API access denied (403). Please verify your TMDB API key.';
    }
    if (status === 404) {
      return 'Requested TMDB resource was not found (404).';
    }
    if (status === 429) {
      return 'TMDB API rate limit reached (429). Please wait a moment and retry.';
    }
    if (status === 504 || err.code === 'ECONNABORTED') {
      return 'TMDB request timed out. Please retry.';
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

