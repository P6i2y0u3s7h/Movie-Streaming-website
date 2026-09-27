import React, { useEffect, useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FiFilter, FiChevronDown } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import MovieCard from '../components/cards/MovieCard';
import { MovieCardSkeleton } from '../components/common/Skeleton';
import HeroBanner from '../components/hero/HeroBanner';
import { useProfile } from '../contexts/ProfileContext';
import {
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getNowPlayingMovies,
  discoverMovies,
} from '../services/tmdb';
import { SORT_OPTIONS, MOVIE_GENRES } from '../utils';
import type { Movie } from '../types';

const FILTER_GENRES = Object.entries(MOVIE_GENRES).slice(0, 10);
const YEARS = Array.from({ length: 20 }, (_, i) => (2024 - i).toString());

const MoviesPage: React.FC = () => {
  const { isKidsActive } = useProfile();
  const [activeTab, setActiveTab] = useState<'popular' | 'top_rated' | 'upcoming' | 'now_playing'>('popular');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [heroMovies, setHeroMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<number | undefined>();
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [sortBy, setSortBy] = useState('popularity.desc');
  const [showFilters, setShowFilters] = useState(false);
  const loaderRef = useRef<HTMLDivElement>(null);

  const fetchMovies = useCallback(async (p: number, reset = false) => {
    setLoading(true);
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

      // Filter out mature content for Kids profile
      const filtered = isKidsActive
        ? data.results.filter(
            (m: Movie) => !m.adult && !m.genre_ids?.includes(27) && !m.genre_ids?.includes(53)
          )
        : data.results;

      if (reset) {
        setMovies(filtered);
        setHeroMovies(filtered.slice(0, 5));
      } else {
        setMovies(prev => [...prev, ...filtered]);
      }
      setHasMore(p < data.total_pages && p < 15);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedGenre, selectedYear, sortBy, isKidsActive]);

  // Reset on filter change
  useEffect(() => {
    setPage(1);
    fetchMovies(1, true);
  }, [fetchMovies]);

  // Infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          const next = page + 1;
          setPage(next);
          fetchMovies(next);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, loading, page, fetchMovies]);

  const TABS = [
    { id: 'popular', label: 'Popular' },
    { id: 'top_rated', label: 'Top Rated' },
    { id: 'now_playing', label: 'Now Playing' },
    { id: 'upcoming', label: 'Upcoming' },
  ];

  return (
    <MainLayout hero>
      {/* Hero */}
      {heroMovies.length > 0 && (
        <HeroBanner movies={heroMovies} mediaType="movie" />
      )}

      <div className="cv-container pt-6 sm:pt-8 pb-16">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-3.5 sm:mb-4">
          <h1 className="font-inter font-black text-xl sm:text-2xl md:text-3xl">Movies</h1>

          {/* Tabs */}
          <div className="flex items-center gap-1 glass rounded-xl p-1">
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  activeTab === t.id ? 'bg-cv-red text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="mb-4 sm:mb-5">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 text-xs sm:text-sm text-white/70 hover:text-white transition-colors mb-3"
          >
            <FiFilter size={14} />
            Filters
            <FiChevronDown size={14} className={`transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          </button>

          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="glass rounded-xl p-3 sm:p-4 flex flex-wrap gap-3 sm:gap-4 mb-3"
            >
              {/* Genre filter */}
              <div>
                <label className="text-xs text-white/50 block mb-1.5">Genre</label>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                  <button
                    onClick={() => setSelectedGenre(undefined)}
                    className={`chip transition-all ${!selectedGenre ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''}`}
                  >All</button>
                  {FILTER_GENRES.map(([id, name]) => (
                    <button
                      key={id}
                      onClick={() => setSelectedGenre(Number(id))}
                      className={`chip transition-all ${selectedGenre === Number(id) ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''}`}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sort */}
              <div>
                <label className="text-xs text-white/50 block mb-1.5">Sort By</label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="input-dark !py-1.5 !w-auto text-xs sm:text-sm"
                >
                  {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>

              {/* Year */}
              <div>
                <label className="text-xs text-white/50 block mb-1.5">Year</label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="input-dark !py-1.5 !w-auto text-xs sm:text-sm"
                >
                  <option value="">All Years</option>
                  {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </motion.div>
          )}
        </div>

        {/* Grid: 24px gap desktop (20-24px), 20px tablet (16-20px), 16px mobile (12-16px) */}
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5 md:gap-6">
          {movies.map((movie) => (
            <MovieCard key={`${movie.id}-movie`} movie={movie} mediaType="movie" />
          ))}
          {loading && Array.from({ length: 12 }).map((_, i) => <MovieCardSkeleton key={i} />)}
        </div>

        {/* Loader sentinel */}
        <div ref={loaderRef} className="h-10" />

        {!hasMore && movies.length > 0 && (
          <p className="text-center text-white/30 text-xs sm:text-sm py-6">You've seen it all! 🎬</p>
        )}
      </div>
    </MainLayout>
  );
};

export default MoviesPage;
