import React, { useEffect, useState, useCallback, useRef } from 'react';
import MainLayout from '../layouts/MainLayout';
import HeroBanner from '../components/hero/HeroBanner';
import MovieRow from '../components/rows/MovieRow';
import { HeroBannerSkeleton } from '../components/common/Skeleton';
import { useProfile } from '../contexts/ProfileContext';
import { useFavorites } from '../contexts/FavoritesContext';
import { useWatchHistory } from '../contexts/WatchHistoryContext';
import {
  getTrending,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getNowPlayingMovies,
  getMoviesByGenre,
  getKidsMovies,
  getMovieRecommendations,
  getMovieSimilar,
  formatTmdbError,
} from '../services/tmdb';
import type { Movie, FavoriteItem, WatchHistoryItem } from '../types';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType: 'movie';
  isRecommended?: boolean;
  error?: string | null;
}

const fetchPersonalizedMovieRecommendations = async (
  favorites: FavoriteItem[],
  history: WatchHistoryItem[],
  isKids: boolean
): Promise<Movie[]> => {
  const candidates: number[] = [];

  if (Array.isArray(favorites)) {
    for (const f of favorites) {
      const id = Number(f.movieId);
      if (id && !isNaN(id) && (f.mediaType === 'movie' || !f.mediaType)) {
        candidates.push(id);
      }
    }
  }

  if (Array.isArray(history)) {
    for (const h of history) {
      const id = Number(h.movieId);
      if (id && !isNaN(id) && (h.mediaType === 'movie' || !h.mediaType) && !candidates.includes(id)) {
        candidates.push(id);
      }
    }
  }

  const collected: Movie[] = [];
  const candidateIds = new Set(candidates);

  for (const id of candidates.slice(0, 4)) {
    try {
      const data = await getMovieRecommendations(id).catch(() => null);
      const results =
        data?.results || (await getMovieSimilar(id).catch(() => null))?.results || [];
      for (const m of results) {
        if (m && m.id && !candidateIds.has(m.id) && (m.poster_path || m.backdrop_path)) {
          if (!collected.some((ex) => ex.id === m.id)) {
            if (isKids && (m.adult || m.genre_ids?.includes(27) || m.genre_ids?.includes(53))) {
              continue;
            }
            collected.push({ ...m, media_type: 'movie' });
          }
        }
      }
      if (collected.length >= 15) break;
    } catch {
      // Continue next candidate
    }
  }

  if (collected.length >= 6) return collected;

  // Fallback: high-rated curated movies
  try {
    const top = await getTopRatedMovies(1);
    if (top?.results) {
      for (const m of top.results) {
        if (m && m.id && (m.poster_path || m.backdrop_path)) {
          if (!collected.some((ex) => ex.id === m.id)) {
            if (isKids && (m.adult || m.genre_ids?.includes(27) || m.genre_ids?.includes(53))) {
              continue;
            }
            collected.push({ ...m, media_type: 'movie' });
          }
        }
      }
    }
  } catch {
    // ignore
  }

  return collected;
};

const MoviesPage: React.FC = () => {
  const { activeProfile, isKidsActive } = useProfile();
  const { favorites } = useFavorites();
  const { history } = useWatchHistory();

  // Hero banner state
  const [heroMovies, setHeroMovies] = useState<Movie[]>([]);
  const [heroLoading, setHeroLoading] = useState(true);

  // Horizontal movie rows
  const [rows, setRows] = useState<RowData[]>([]);
  const rowFetchersRef = useRef<Record<number, () => void>>({});
  const fetchedRowsRef = useRef<Set<number>>(new Set());
  const favoritesRef = useRef(favorites);
  const historyRef = useRef(history);
  favoritesRef.current = favorites;
  historyRef.current = history;

  const isKids = Boolean(isKidsActive);
  const profileName = activeProfile?.name || 'You';

  const updateRow = useCallback((index: number, movies: Movie[], loading = false, error: string | null = null) => {
    const valid = (movies || []).filter((m) => m && m.id);
    setRows((prev) => {
      const next = [...prev];
      if (next[index]) {
        next[index] = { ...next[index], movies: valid, loading, error };
      }
      return next;
    });
  }, []);

  const triggerRowLoad = useCallback((index: number, force = false) => {
    if (!force && fetchedRowsRef.current.has(index)) return;
    const fn = rowFetchersRef.current[index];
    if (fn) {
      if (force) {
        setRows((prev) => {
          const next = [...prev];
          if (next[index]) {
            next[index] = { ...next[index], loading: true, error: null };
          }
          return next;
        });
      }
      fetchedRowsRef.current.add(index);
      fn();
    }
  }, []);

  // 1. Load Hero Banner & Horizontal Carousels progressively
  useEffect(() => {
    setHeroLoading(true);
    fetchedRowsRef.current = new Set();
    rowFetchersRef.current = {};

    if (isKids) {
      // Kids Profile Experience
      getKidsMovies(1)
        .then((d) => {
          const clean = (d.results || []).filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'movie' as const }));
          setHeroMovies(clean.slice(0, 5));
        })
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const kidsRows: RowData[] = [
        { title: 'Top Picks for Kids', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Animated Wonders', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Family Adventures', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Fun & Comedy', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Magical Fantasy', movies: [], loading: true, mediaType: 'movie' },
      ];
      setRows(kidsRows);

      const factories: Array<[number, () => Promise<{ results: Movie[] }>]> = [
        [0, () => getKidsMovies(2)],
        [1, () => getMoviesByGenre(16, 1)],
        [2, () => getMoviesByGenre(10751, 1)],
        [3, () => getMoviesByGenre(35, 1)],
        [4, () => getMoviesByGenre(14, 1)],
      ];

      factories.forEach(([index, makePromise]) => {
        rowFetchersRef.current[index] = () => {
          makePromise()
            .then((d) =>
              updateRow(
                index,
                (d.results || []).filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'movie' as const })),
                false,
                null
              )
            )
            .catch((err) => updateRow(index, [], false, formatTmdbError(err)));
        };
      });

      [0, 1, 2].forEach((idx) => triggerRowLoad(idx));
    } else {
      // Regular Experience: Trending, Popular, Blockbusters, Recommended, etc.
      getTrending('movie', 'week')
        .then((d) => {
          const list = (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }));
          setHeroMovies(list.slice(0, 5));
        })
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const initialRows: RowData[] = [
        { title: `Recommended Movies for ${profileName}`, movies: [], loading: true, mediaType: 'movie', isRecommended: true },
        { title: 'Trending Movies', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Popular Movies', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Blockbuster Hits', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Top Rated Movies', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Upcoming Releases', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Now Playing in Theaters', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Action & Thrills', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Sci-Fi & Cyberpunk', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Comedy Hits', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Horror & Suspense', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Drama & Romance', movies: [], loading: true, mediaType: 'movie' },
        { title: 'Animation & Family', movies: [], loading: true, mediaType: 'movie' },
      ];
      setRows(initialRows);

      rowFetchersRef.current[0] = () => {
        fetchPersonalizedMovieRecommendations(favoritesRef.current, historyRef.current, false)
          .then((recs) => updateRow(0, recs, false, null))
          .catch((err) => updateRow(0, [], false, formatTmdbError(err)));
      };

      const factories: Array<[number, () => Promise<{ results: Movie[] }>]> = [
        [1, () => getTrending('movie', 'week')],
        [2, () => getPopularMovies(1)],
        [3, () => getTopRatedMovies(1)],
        [4, () => getTopRatedMovies(2)],
        [5, () => getUpcomingMovies(1)],
        [6, () => getNowPlayingMovies(1)],
        [7, () => getMoviesByGenre(28, 1)],
        [8, () => getMoviesByGenre(878, 1)],
        [9, () => getMoviesByGenre(35, 1)],
        [10, () => getMoviesByGenre(27, 1)],
        [11, () => getMoviesByGenre(18, 1)],
        [12, () => getMoviesByGenre(16, 1)],
      ];

      factories.forEach(([index, makePromise]) => {
        rowFetchersRef.current[index] = () => {
          makePromise()
            .then((d) =>
              updateRow(
                index,
                (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const })),
                false,
                null
              )
            )
            .catch((err) => updateRow(index, [], false, formatTmdbError(err)));
        };
      });

      [0, 1, 2].forEach((idx) => triggerRowLoad(idx));
    }
  }, [isKids, profileName, updateRow, triggerRowLoad]);

  // Refresh only personalized row 0 when favorites/history update
  useEffect(() => {
    if (isKids) return;
    if (fetchedRowsRef.current.has(0)) {
      triggerRowLoad(0, true);
    }
  }, [favorites, history, isKids, triggerRowLoad]);

  // Auto-retry errored rows when connection returns
  useEffect(() => {
    const handleOnline = () => {
      setRows((prev) => {
        prev.forEach((row, idx) => {
          if (row.error) setTimeout(() => triggerRowLoad(idx, true), 50);
        });
        return prev;
      });
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [triggerRowLoad]);

  return (
    <MainLayout hero>
      {/* ── Top Hero Banner (Rotating Featured Movies) ── */}
      {heroLoading && heroMovies.length === 0 ? (
        <HeroBannerSkeleton />
      ) : heroMovies.length > 0 ? (
        <HeroBanner movies={heroMovies} mediaType="movie" />
      ) : null}

      {/* ── Horizontal Movie Carousels (Trending, Popular, Blockbusters, Recommended, Genres) ── */}
      <div className="relative z-10 -mt-16 sm:-mt-24 space-y-2 sm:space-y-4 pb-16">
        {rows.map((row, idx) => (
          <MovieRow
            key={row.title}
            title={row.title}
            movies={row.movies}
            loading={row.loading}
            mediaType={row.mediaType}
            isRecommended={row.isRecommended}
            error={row.error}
            onVisible={() => triggerRowLoad(idx)}
            onRetry={() => triggerRowLoad(idx, true)}
          />
        ))}
      </div>
    </MainLayout>
  );
};

export default MoviesPage;
