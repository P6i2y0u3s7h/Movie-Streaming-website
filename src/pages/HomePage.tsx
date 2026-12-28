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
  getPopularTV,
  getMoviesByGenre,
  getTopRatedTV,
  getMovieRecommendations,
  getTVRecommendations,
  getMovieSimilar,
  getTVSimilar,
  getKidsMovies,
  formatTmdbError,
} from '../services/tmdb';
import type { Movie, FavoriteItem, WatchHistoryItem } from '../types';
import { FiShield } from 'react-icons/fi';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType?: 'movie' | 'tv';
  error?: string | null;
}

const fetchPersonalizedRecommendations = async (
  favorites: FavoriteItem[],
  history: WatchHistoryItem[],
  profileName: string
): Promise<Movie[]> => {
  const candidates: Array<{ id: number; mediaType: string }> = [];

  // Add favorites first (highest user intent)
  if (Array.isArray(favorites)) {
    for (const f of favorites) {
      const id = Number(f.movieId);
      if (id && !isNaN(id)) {
        candidates.push({ id, mediaType: f.mediaType || 'movie' });
      }
    }
  }

  // Add watch history items (recent engagement)
  if (Array.isArray(history)) {
    for (const h of history) {
      const id = Number(h.movieId);
      if (id && !isNaN(id) && !candidates.some((c) => c.id === id)) {
        candidates.push({ id, mediaType: h.mediaType || 'movie' });
      }
    }
  }

  const collectedMovies: Movie[] = [];
  const candidateIds = new Set(candidates.map((c) => c.id));

  // Query TMDB recommendations/similar for candidate items
  for (const candidate of candidates.slice(0, 5)) {
    try {
      let results: Movie[] = [];
      if (candidate.mediaType === 'tv') {
        const data = await getTVRecommendations(candidate.id).catch(() => null);
        if (data?.results && data.results.length > 0) {
          results = data.results.map((m) => ({ ...m, media_type: 'tv' as const }));
        } else {
          const simData = await getTVSimilar(candidate.id).catch(() => null);
          if (simData?.results) {
            results = simData.results.map((m) => ({ ...m, media_type: 'tv' as const }));
          }
        }
      } else {
        const data = await getMovieRecommendations(candidate.id).catch(() => null);
        if (data?.results && data.results.length > 0) {
          results = data.results.map((m) => ({ ...m, media_type: 'movie' as const }));
        } else {
          const simData = await getMovieSimilar(candidate.id).catch(() => null);
          if (simData?.results) {
            results = simData.results.map((m) => ({ ...m, media_type: 'movie' as const }));
          }
        }
      }

      for (const m of results) {
        if (m && m.id && !candidateIds.has(m.id) && (m.poster_path || m.backdrop_path)) {
          if (!collectedMovies.some((existing) => existing.id === m.id)) {
            collectedMovies.push(m);
          }
        }
      }

      if (collectedMovies.length >= 15) break;
    } catch {
      // Continue to next candidate
    }
  }

  // If user candidate items produced enough recommendations, return them
  if (collectedMovies.length >= 6) {
    return collectedMovies;
  }

  // Fallback 1: profile name genre hints
  const lowerName = (profileName || '').toLowerCase();
  let genreId: number | null = null;
  if (lowerName.includes('action')) genreId = 28;
  else if (lowerName.includes('comedy')) genreId = 35;
  else if (lowerName.includes('sci-fi') || lowerName.includes('scifi')) genreId = 878;
  else if (lowerName.includes('horror')) genreId = 27;
  else if (lowerName.includes('drama')) genreId = 18;
  else if (lowerName.includes('romance')) genreId = 10749;
  else if (lowerName.includes('family')) genreId = 10751;
  else if (lowerName.includes('anime') || lowerName.includes('animation')) genreId = 16;

  if (genreId) {
    try {
      const gData = await getMoviesByGenre(genreId);
      if (gData?.results) {
        for (const m of gData.results) {
          if (m && m.id && !candidateIds.has(m.id) && (m.poster_path || m.backdrop_path)) {
            if (!collectedMovies.some((existing) => existing.id === m.id)) {
              collectedMovies.push({ ...m, media_type: 'movie' });
            }
          }
        }
        if (collectedMovies.length >= 6) return collectedMovies;
      }
    } catch {
      // ignore
    }
  }

  // Fallback 2: High-rated curated titles (distinct from Trending Today)
  let lastError: unknown = null;
  try {
    const topRated = await getTopRatedMovies(1);
    if (topRated?.results) {
      for (const m of topRated.results) {
        if (m && m.id && (m.poster_path || m.backdrop_path)) {
          if (!collectedMovies.some((existing) => existing.id === m.id)) {
            collectedMovies.push({ ...m, media_type: 'movie' });
          }
        }
      }
    }
  } catch (err) {
    lastError = err;
  }

  // Fallback 3: supplement with trending movies if still under 6
  if (collectedMovies.length < 6) {
    try {
      const trending = await getTrending('movie', 'day');
      if (trending?.results) {
        for (const m of trending.results) {
          if (m && m.id && !collectedMovies.some((existing) => existing.id === m.id)) {
            collectedMovies.push({ ...m, media_type: 'movie' });
          }
        }
      }
    } catch (err) {
      lastError = lastError || err;
    }
  }

  if (collectedMovies.length === 0 && lastError) {
    throw lastError;
  }

  return collectedMovies;
};

const HomePage: React.FC = () => {
  const { activeProfile } = useProfile();
  const { favorites } = useFavorites();
  const { history } = useWatchHistory();

  const [heroMovies, setHeroMovies] = useState<Movie[]>([]);
  const [heroLoading, setHeroLoading] = useState(true);
  const [rows, setRows] = useState<RowData[]>([]);
  const rowFetchersRef = useRef<Record<number, () => void>>({});
  const fetchedRowsRef = useRef<Set<number>>(new Set());
  const favoritesRef = useRef(favorites);
  const historyRef = useRef(history);
  favoritesRef.current = favorites;
  historyRef.current = history;

  const isKids = Boolean(activeProfile?.isKidsProfile);

  const updateRow = useCallback((index: number, movies: Movie[], loading = false, error: string | null = null) => {
    const validMovies = (movies || []).filter((m) => m && m.id);
    setRows((prev) => {
      const next = [...prev];
      if (next[index]) {
        next[index] = { ...next[index], movies: validMovies, loading, error };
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

  useEffect(() => {
    setHeroLoading(true);
    fetchedRowsRef.current = new Set();
    rowFetchersRef.current = {};

    if (isKids) {
      // ── Kids Profile Experience ──
      // Hero: Top family & animated movies
      getKidsMovies(1)
        .then((d) => setHeroMovies(d.results.slice(0, 5)))
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const kidsRows: RowData[] = [
        { title: 'Top Picks for Kids', movies: [], loading: true },
        { title: 'Animated Wonders', movies: [], loading: true },
        { title: 'Family Adventures', movies: [], loading: true },
        { title: 'Fun & Comedy', movies: [], loading: true },
        { title: 'Magical Fantasy', movies: [], loading: true },
        { title: 'Kids Sci-Fi & Fun', movies: [], loading: true },
      ];
      setRows(kidsRows);

      const kidsFactories: Array<[number, () => Promise<{ results: Movie[] }>]> = [
        [0, () => getKidsMovies(2)],
        [1, () => getMoviesByGenre(16)],
        [2, () => getMoviesByGenre(10751)],
        [3, () => getMoviesByGenre(35)],
        [4, () => getMoviesByGenre(14)],
        [5, () => getMoviesByGenre(878)],
      ];

      kidsFactories.forEach(([index, makePromise]) => {
        rowFetchersRef.current[index] = () => {
          makePromise()
            .then((d) => updateRow(index, (d.results || []).filter((m) => !m.adult), false, null))
            .catch((err) => updateRow(index, [], false, formatTmdbError(err)));
        };
      });

      // Load top 3 rows immediately; remaining rows load progressively as user scrolls
      [0, 1, 2].forEach((idx) => triggerRowLoad(idx));
    } else {
      // ── Regular Profile Experience ──
      const profileName = activeProfile?.name || 'You';

      getTrending('movie', 'week')
        .then((d) => setHeroMovies(d.results.slice(0, 5)))
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      // Build row structure including personalized recommendations
      const initialRows: RowData[] = [
        { title: `Recommended for ${profileName}`, movies: [], loading: true },
        { title: 'Trending Today', movies: [], loading: true },
        { title: 'Trending Week', movies: [], loading: true },
        { title: 'Popular Movies', movies: [], loading: true },
        { title: 'Top Rated', movies: [], loading: true },
        { title: 'Upcoming Releases', movies: [], loading: true },
        { title: 'Popular TV Shows', movies: [], loading: true, mediaType: 'tv' },
        { title: 'Action & Thrills', movies: [], loading: true },
        { title: 'Adventure', movies: [], loading: true },
        { title: 'Sci-Fi & Cyberpunk', movies: [], loading: true },
        { title: 'Comedy', movies: [], loading: true },
        { title: 'Drama', movies: [], loading: true },
        { title: 'Horror', movies: [], loading: true },
        { title: 'Romance', movies: [], loading: true },
        { title: 'Animation', movies: [], loading: true },
        { title: 'Top Rated TV', movies: [], loading: true, mediaType: 'tv' },
      ];
      setRows(initialRows);

      // Row 0: Personalized recommendation
      rowFetchersRef.current[0] = () => {
        fetchPersonalizedRecommendations(favoritesRef.current, historyRef.current, profileName)
          .then((recs) => {
            updateRow(0, recs, false, null);
          })
          .catch(async (err) => {
            try {
              const fallback = await getTopRatedMovies(1);
              updateRow(0, fallback?.results || [], false, null);
            } catch (fallbackErr) {
              updateRow(0, [], false, formatTmdbError(fallbackErr || err));
            }
          });
      };

      // Remaining rows (1 to 15) — fetched progressively when scrolled near viewport
      const rowFactories: Array<[number, () => Promise<{ results: Movie[] }>]> = [
        [1, () => getTrending('all', 'day')],
        [2, () => getTrending('all', 'week')],
        [3, () => getPopularMovies()],
        [4, () => getTopRatedMovies()],
        [5, () => getUpcomingMovies()],
        [6, () => getPopularTV()],
        [7, () => getMoviesByGenre(28)],
        [8, () => getMoviesByGenre(12)],
        [9, () => getMoviesByGenre(878)],
        [10, () => getMoviesByGenre(35)],
        [11, () => getMoviesByGenre(18)],
        [12, () => getMoviesByGenre(27)],
        [13, () => getMoviesByGenre(10749)],
        [14, () => getMoviesByGenre(16)],
        [15, () => getTopRatedTV()],
      ];

      rowFactories.forEach(([index, makePromise]) => {
        rowFetchersRef.current[index] = () => {
          makePromise()
            .then((d) => updateRow(index, d.results || [], false, null))
            .catch((err) => updateRow(index, [], false, formatTmdbError(err)));
        };
      });

      // Load top 3 rows immediately; remaining rows load progressively on scroll
      [0, 1, 2].forEach((idx) => triggerRowLoad(idx));
    }
  }, [isKids, activeProfile?.profileId, activeProfile?.name, updateRow, triggerRowLoad]);

  // Refresh only personalized row 0 when favorites or watch history load/change
  useEffect(() => {
    if (isKids) return;
    if (fetchedRowsRef.current.has(0)) {
      triggerRowLoad(0, true);
    }
  }, [favorites, history, isKids, triggerRowLoad]);

  // Automatically retry any errored rows when internet connection returns
  useEffect(() => {
    const handleOnline = () => {
      setRows((prev) => {
        prev.forEach((row, idx) => {
          if (row.error) {
            setTimeout(() => triggerRowLoad(idx, true), 50);
          }
        });
        return prev;
      });
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [triggerRowLoad]);

  return (
    <MainLayout hero>
      <div className="page-enter">
        {/* Kids Profile Indicator Banner */}
        {isKids && (
          <div className="relative z-20 bg-blue-600/90 text-white px-4 py-2 text-center text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 shadow-lg backdrop-blur-md">
            <FiShield size={16} />
            <span>
              <strong>Kids Profile Active:</strong> Viewing family-friendly movies, cartoons, and TV shows.
            </span>
          </div>
        )}

        {/* Hero Banner */}
        {heroLoading ? (
          <HeroBannerSkeleton />
        ) : (
          <HeroBanner movies={heroMovies} mediaType="movie" />
        )}

        {/* Subtle CineVault Ambient Lighting in Background */}
        <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none">
          <div className="absolute top-[25%] left-[-8%] w-[550px] h-[550px] bg-cv-red/[0.035] rounded-full blur-[140px]" />
          <div className="absolute top-[65%] right-[-8%] w-[650px] h-[650px] bg-cv-red/[0.025] rounded-full blur-[160px]" />
        </div>

        {/* Movie Row Sections: clean boundary below hero, 44px gap desktop, 32px gap mobile */}
        <div className="relative z-10 mt-6 sm:mt-8 flex flex-col gap-8 md:gap-11 pb-20">
          {rows.map((row, i) => (
            <MovieRow
              key={`${row.title}-${i}-${activeProfile?.profileId}`}
              title={row.title}
              movies={row.movies}
              loading={row.loading}
              mediaType={(row.mediaType as 'movie' | 'tv') || 'movie'}
              isRecommended={i === 0 || row.title.includes('Recommended')}
              error={row.error}
              onVisible={() => triggerRowLoad(i)}
              onRetry={() => triggerRowLoad(i, true)}
            />
          ))}
        </div>
      </div>
    </MainLayout>
  );
};

export default HomePage;
