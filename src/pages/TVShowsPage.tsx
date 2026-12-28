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
  getPopularTV,
  getTopRatedTV,
  getAiringToday,
  getTVsByGenre,
  getTVRecommendations,
  getTVSimilar,
  formatTmdbError,
} from '../services/tmdb';
import type { Movie, FavoriteItem, WatchHistoryItem } from '../types';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType: 'tv';
  isRecommended?: boolean;
  error?: string | null;
}

const fetchPersonalizedTVRecommendations = async (
  favorites: FavoriteItem[],
  history: WatchHistoryItem[],
  isKids: boolean
): Promise<Movie[]> => {
  const candidates: number[] = [];

  if (Array.isArray(favorites)) {
    for (const f of favorites) {
      const id = Number(f.movieId);
      if (id && !isNaN(id) && f.mediaType === 'tv') {
        candidates.push(id);
      }
    }
  }

  if (Array.isArray(history)) {
    for (const h of history) {
      const id = Number(h.movieId);
      if (id && !isNaN(id) && h.mediaType === 'tv' && !candidates.includes(id)) {
        candidates.push(id);
      }
    }
  }

  const collected: Movie[] = [];
  const candidateIds = new Set(candidates);

  for (const id of candidates.slice(0, 4)) {
    try {
      const data = await getTVRecommendations(id).catch(() => null);
      const results =
        data?.results || (await getTVSimilar(id).catch(() => null))?.results || [];
      for (const m of results) {
        if (m && m.id && !candidateIds.has(m.id) && (m.poster_path || m.backdrop_path)) {
          if (!collected.some((ex) => ex.id === m.id)) {
            if (isKids && (m.adult || m.genre_ids?.includes(27) || m.genre_ids?.includes(80))) {
              continue;
            }
            collected.push({ ...m, media_type: 'tv' });
          }
        }
      }
      if (collected.length >= 15) break;
    } catch {
      // Continue next candidate
    }
  }

  if (collected.length >= 6) return collected;

  // Fallback: high-rated curated TV series
  try {
    const top = await getTopRatedTV(1);
    if (top?.results) {
      for (const m of top.results) {
        if (m && m.id && (m.poster_path || m.backdrop_path)) {
          if (!collected.some((ex) => ex.id === m.id)) {
            if (isKids && (m.adult || m.genre_ids?.includes(27) || m.genre_ids?.includes(80))) {
              continue;
            }
            collected.push({ ...m, media_type: 'tv' });
          }
        }
      }
    }
  } catch {
    // ignore
  }

  return collected;
};

const TVShowsPage: React.FC = () => {
  const { activeProfile, isKidsActive } = useProfile();
  const { favorites } = useFavorites();
  const { history } = useWatchHistory();

  // Hero banner state
  const [heroShows, setHeroShows] = useState<Movie[]>([]);
  const [heroLoading, setHeroLoading] = useState(true);

  // Horizontal series rows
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

  // Load Hero Banner & Horizontal Carousels progressively
  useEffect(() => {
    setHeroLoading(true);
    fetchedRowsRef.current = new Set();
    rowFetchersRef.current = {};

    if (isKids) {
      // Kids Profile Experience
      getTVsByGenre(10762, 1)
        .then((d) => {
          const clean = (d.results || []).filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'tv' as const }));
          setHeroShows(clean.slice(0, 5));
        })
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const kidsRows: RowData[] = [
        { title: 'Top Series for Kids', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Animated TV Adventures', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Family TV Favorites', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Fun & Comedy Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Fantasy & Magic', movies: [], loading: true, mediaType: 'tv' },
      ];
      setRows(kidsRows);

      const factories: Array<[number, () => Promise<{ results: Movie[] }>]> = [
        [0, () => getTVsByGenre(10762, 1)],
        [1, () => getTVsByGenre(16, 1)],
        [2, () => getTVsByGenre(10751, 1)],
        [3, () => getTVsByGenre(35, 1)],
        [4, () => getTVsByGenre(10765, 1)],
      ];

      factories.forEach(([index, makePromise]) => {
        rowFetchersRef.current[index] = () => {
          makePromise()
            .then((d) =>
              updateRow(
                index,
                (d.results || []).filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'tv' as const })),
                false,
                null
              )
            )
            .catch((err) => updateRow(index, [], false, formatTmdbError(err)));
        };
      });

      [0, 1, 2].forEach((idx) => triggerRowLoad(idx));
    } else {
      // Regular Experience: Trending, Popular, Verse Originals, Recommended, etc.
      getTrending('tv', 'week')
        .then((d) => {
          const list = (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }));
          setHeroShows(list.slice(0, 5));
        })
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const initialRows: RowData[] = [
        { title: `Recommended Series for ${profileName}`, movies: [], loading: true, mediaType: 'tv', isRecommended: true },
        { title: 'Trending Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Popular Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Verse Originals', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Top Rated Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Airing Today & New Episodes', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Action & Adventure Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Sci-Fi & Fantasy Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Comedy Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Crime & Drama Series', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Animation & Anime', movies: [], loading: true, mediaType: 'tv' },
      ];
      setRows(initialRows);

      rowFetchersRef.current[0] = () => {
        fetchPersonalizedTVRecommendations(favoritesRef.current, historyRef.current, false)
          .then((recs) => updateRow(0, recs, false, null))
          .catch((err) => updateRow(0, [], false, formatTmdbError(err)));
      };

      const factories: Array<[number, () => Promise<{ results: Movie[] }>]> = [
        [1, () => getTrending('tv', 'week')],
        [2, () => getPopularTV(1)],
        [3, () => getTopRatedTV(1)],
        [4, () => getTopRatedTV(2)],
        [5, () => getAiringToday(1)],
        [6, () => getTVsByGenre(10759, 1)],
        [7, () => getTVsByGenre(10765, 1)],
        [8, () => getTVsByGenre(35, 1)],
        [9, () => getTVsByGenre(18, 1)],
        [10, () => getTVsByGenre(16, 1)],
      ];

      factories.forEach(([index, makePromise]) => {
        rowFetchersRef.current[index] = () => {
          makePromise()
            .then((d) =>
              updateRow(
                index,
                (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const })),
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
      {/* ── Top Hero Banner (Rotating TV Series) ── */}
      {heroLoading && heroShows.length === 0 ? (
        <HeroBannerSkeleton />
      ) : heroShows.length > 0 ? (
        <HeroBanner movies={heroShows} mediaType="tv" />
      ) : null}

      {/* ── Horizontal Series Carousels (Trending, Popular, Verse Originals, Recommended) ── */}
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

export default TVShowsPage;
