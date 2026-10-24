import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FiFilter, FiChevronDown } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import HeroBanner from '../components/hero/HeroBanner';
import MovieRow from '../components/rows/MovieRow';
import MovieCard from '../components/cards/MovieCard';
import { HeroBannerSkeleton, MovieCardSkeleton } from '../components/common/Skeleton';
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
  discoverMovies,
} from '../services/tmdb';
import { SORT_OPTIONS, MOVIE_GENRES } from '../utils';
import type { Movie, FavoriteItem, WatchHistoryItem } from '../types';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType: 'movie';
  isRecommended?: boolean;
}

const FILTER_GENRES = Object.entries(MOVIE_GENRES).slice(0, 10);
const YEARS = Array.from({ length: 20 }, (_, i) => (2024 - i).toString());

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

  // Explore grid state
  const [activeTab, setActiveTab] = useState<'popular' | 'top_rated' | 'upcoming' | 'now_playing'>('popular');
  const [gridMovies, setGridMovies] = useState<Movie[]>([]);
  const [gridLoading, setGridLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<number | undefined>();
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [showFilters, setShowFilters] = useState(false);
  const loaderRef = useRef<HTMLDivElement>(null);

  const isKids = Boolean(isKidsActive);
  const profileName = activeProfile?.name || 'You';

  const updateRow = useCallback((index: number, movies: Movie[], loading = false) => {
    setRows((prev) => {
      const next = [...prev];
      if (next[index]) {
        next[index] = { ...next[index], movies, loading };
      }
      return next;
    });
  }, []);

  // 1. Load Hero Banner & Horizontal Carousels
  useEffect(() => {
    setHeroLoading(true);

    if (isKids) {
      // Kids Profile Experience
      getKidsMovies(1)
        .then((d) => {
          const clean = d.results.filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'movie' as const }));
          setHeroMovies(clean.slice(0, 5));
        })
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const kidsRows: RowData[] = [
        { title: '🎈 Top Picks for Kids', movies: [], loading: true, mediaType: 'movie' },
        { title: '🎨 Animated Wonders', movies: [], loading: true, mediaType: 'movie' },
        { title: '🧸 Family Adventures', movies: [], loading: true, mediaType: 'movie' },
        { title: '😂 Fun & Comedy', movies: [], loading: true, mediaType: 'movie' },
        { title: '✨ Magical Fantasy', movies: [], loading: true, mediaType: 'movie' },
      ];
      setRows(kidsRows);

      const fetches: Array<[number, Promise<{ results: Movie[] }>]> = [
        [0, getKidsMovies(2)],
        [1, getMoviesByGenre(16, 1)], // Animation
        [2, getMoviesByGenre(10751, 1)], // Family
        [3, getMoviesByGenre(35, 1)], // Comedy
        [4, getMoviesByGenre(14, 1)], // Fantasy
      ];

      fetches.forEach(([index, promise]) => {
        promise
          .then((d) =>
            updateRow(
              index,
              d.results.filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'movie' as const }))
            )
          )
          .catch(() => updateRow(index, []));
      });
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
        { title: `✨ Recommended Movies for ${profileName}`, movies: [], loading: true, mediaType: 'movie', isRecommended: true },
        { title: '🔥 Trending Movies', movies: [], loading: true, mediaType: 'movie' },
        { title: '⭐ Popular Movies', movies: [], loading: true, mediaType: 'movie' },
        { title: '🎬 Blockbuster Hits', movies: [], loading: true, mediaType: 'movie' },
        { title: '🌟 Top Rated Movies', movies: [], loading: true, mediaType: 'movie' },
        { title: '🆕 Upcoming Releases', movies: [], loading: true, mediaType: 'movie' },
        { title: '🍿 Now Playing in Theaters', movies: [], loading: true, mediaType: 'movie' },
        { title: '💥 Action & Thrills', movies: [], loading: true, mediaType: 'movie' },
        { title: '🚀 Sci-Fi & Cyberpunk', movies: [], loading: true, mediaType: 'movie' },
        { title: '😂 Comedy Hits', movies: [], loading: true, mediaType: 'movie' },
        { title: '😱 Horror & Suspense', movies: [], loading: true, mediaType: 'movie' },
        { title: '🎭 Drama & Romance', movies: [], loading: true, mediaType: 'movie' },
        { title: '🎨 Animation & Family', movies: [], loading: true, mediaType: 'movie' },
      ];
      setRows(initialRows);

      // Row 0: Personalized recommendations
      fetchPersonalizedMovieRecommendations(favorites, history, false).then((recs) => {
        updateRow(0, recs);
      });

      // Row 1: Trending Movies
      getTrending('movie', 'week')
        .then((d) => updateRow(1, (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }))))
        .catch(() => updateRow(1, []));

      // Row 2: Popular Movies
      getPopularMovies(1)
        .then((d) => updateRow(2, (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }))))
        .catch(() => updateRow(2, []));

      // Row 3: Blockbuster Hits (Top Rated page 1)
      getTopRatedMovies(1)
        .then((d) => updateRow(3, (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }))))
        .catch(() => updateRow(3, []));

      // Row 4: Top Rated Movies (page 2)
      getTopRatedMovies(2)
        .then((d) => updateRow(4, (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }))))
        .catch(() => updateRow(4, []));

      // Row 5: Upcoming Releases
      getUpcomingMovies(1)
        .then((d) => updateRow(5, (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }))))
        .catch(() => updateRow(5, []));

      // Row 6: Now Playing in Theaters
      getNowPlayingMovies(1)
        .then((d) => updateRow(6, (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }))))
        .catch(() => updateRow(6, []));

      // Genre Rows
      const genreFetches: Array<[number, number]> = [
        [7, 28],  // Action
        [8, 878], // Sci-Fi
        [9, 35],  // Comedy
        [10, 27], // Horror
        [11, 18], // Drama
        [12, 16], // Animation
      ];

      genreFetches.forEach(([index, genreId]) => {
        getMoviesByGenre(genreId, 1)
          .then((d) => updateRow(index, (d.results || []).map((m) => ({ ...m, media_type: 'movie' as const }))))
          .catch(() => updateRow(index, []));
      });
    }
  }, [isKids, profileName, favorites, history, updateRow]);

  // 2. Fetch Explore Grid Movies (with infinite scroll & filters)
  const fetchGridMovies = useCallback(
    async (p: number, reset = false) => {
      setGridLoading(true);
      try {
        let data;
        if (selectedGenre || selectedYear) {
          data = await discoverMovies({
            sort_by: sortBy,
            with_genres: selectedGenre,
            primary_release_year: selectedYear || undefined,
            page: p,
            'vote_count.gte': 100,
          });
        } else {
          const fns = {
            popular: getPopularMovies,
            top_rated: getTopRatedMovies,
            upcoming: getUpcomingMovies,
            now_playing: getNowPlayingMovies,
          };
          data = await fns[activeTab](p);
        }

        const filtered = isKids
          ? (data.results || []).filter(
              (m: Movie) => !m.adult && !m.genre_ids?.includes(27) && !m.genre_ids?.includes(53)
            )
          : data.results || [];

        const tagged = filtered.map((m: Movie) => ({ ...m, media_type: 'movie' as const }));

        if (reset) {
          setGridMovies(tagged);
        } else {
          setGridMovies((prev) => [...prev, ...tagged]);
        }
        setHasMore(p < data.total_pages && p < 15);
      } catch (e) {
        console.error(e);
      } finally {
        setGridLoading(false);
      }
    },
    [activeTab, selectedGenre, selectedYear, sortBy, isKids]
  );

  useEffect(() => {
    setPage(1);
    fetchGridMovies(1, true);
  }, [fetchGridMovies]);

  // Infinite scroll observer for Explore grid
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !gridLoading) {
          const next = page + 1;
          setPage(next);
          fetchGridMovies(next);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, gridLoading, page, fetchGridMovies]);

  const TABS = [
    { id: 'popular', label: 'Popular' },
    { id: 'top_rated', label: 'Top Rated' },
    { id: 'now_playing', label: 'Now Playing' },
    { id: 'upcoming', label: 'Upcoming' },
  ];

  return (
    <MainLayout hero>
      {/* ── Top Hero Banner (Rotating Featured Movies) ── */}
      {heroLoading && heroMovies.length === 0 ? (
        <HeroBannerSkeleton />
      ) : heroMovies.length > 0 ? (
        <HeroBanner movies={heroMovies} mediaType="movie" />
      ) : null}

      {/* ── Horizontal Movie Carousels (Trending, Popular, Blockbusters, Recommended, Genres) ── */}
      <div className="relative z-10 -mt-16 sm:-mt-24 space-y-2 sm:space-y-4 pb-12">
        {rows.map((row) => (
          <MovieRow
            key={row.title}
            title={row.title}
            movies={row.movies}
            loading={row.loading}
            mediaType={row.mediaType}
            isRecommended={row.isRecommended}
          />
        ))}
      </div>

      {/* ── Explore All Movies (Filterable Grid & Infinite Scroll) ── */}
      <div className="cv-container pt-4 pb-16">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-5 border-t border-white/[0.08] pt-8">
          <div>
            <h2 className="font-inter font-black text-xl sm:text-2xl md:text-3xl text-white">
              Explore All Movies
            </h2>
            <p className="text-white/50 text-xs sm:text-sm mt-0.5">
              Browse the complete CineVault film library with filters and sorting.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 glass rounded-xl p-1 self-stretch sm:self-auto justify-center">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  activeTab === t.id ? 'bg-cv-red text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filters Toggle Button & Drawer */}
        <div className="mb-6">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-xs sm:text-sm text-white/70 hover:text-white transition-colors mb-3 cursor-pointer"
          >
            <FiFilter size={14} />
            Filter & Sort
            <FiChevronDown
              size={14}
              className={`transition-transform duration-200 ${showFilters ? 'rotate-180' : ''}`}
            />
          </button>

          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="glass rounded-xl p-3.5 sm:p-4 flex flex-wrap gap-4 mb-4"
            >
              {/* Genre filter */}
              <div>
                <label className="text-xs text-white/50 block mb-1.5">Genre</label>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  <button
                    onClick={() => setSelectedGenre(undefined)}
                    className={`chip cursor-pointer transition-all ${
                      !selectedGenre ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''
                    }`}
                  >
                    All
                  </button>
                  {FILTER_GENRES.map(([id, name]) => (
                    <button
                      key={id}
                      onClick={() => setSelectedGenre(Number(id))}
                      className={`chip cursor-pointer transition-all ${
                        selectedGenre === Number(id) ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''
                      }`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort By */}
              <div>
                <label className="text-xs text-white/50 block mb-1.5">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input-dark !py-1.5 !w-auto text-xs sm:text-sm cursor-pointer"
                >
                  {SORT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value} className="bg-[#141418] text-white">
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year */}
              <div>
                <label className="text-xs text-white/50 block mb-1.5">Release Year</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="input-dark !py-1.5 !w-auto text-xs sm:text-sm cursor-pointer"
                >
                  <option value="" className="bg-[#141418] text-white">
                    All Years
                  </option>
                  {YEARS.map((y) => (
                    <option key={y} value={y} className="bg-[#141418] text-white">
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </motion.div>
          )}
        </div>

        {/* Movies Grid */}
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5 md:gap-6">
          {gridMovies.map((movie) => (
            <MovieCard key={`${movie.id}-movie-grid`} movie={movie} mediaType="movie" />
          ))}
          {gridLoading &&
            Array.from({ length: 12 }).map((_, i) => <MovieCardSkeleton key={i} />)}
        </div>

        {/* Loader sentinel */}
        <div ref={loaderRef} className="h-10" />

        {!hasMore && gridMovies.length > 0 && (
          <p className="text-center text-white/30 text-xs sm:text-sm py-6">
            You've explored all available movies! 🎬
          </p>
        )}
      </div>
    </MainLayout>
  );
};

export default MoviesPage;
