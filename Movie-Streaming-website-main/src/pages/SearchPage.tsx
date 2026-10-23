import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSearch, FiX, FiTrendingUp } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import MovieCard from '../components/cards/MovieCard';
import { MovieCardSkeleton } from '../components/common/Skeleton';
import {
  getProfileUrl,
  searchMovies,
  searchTV,
  searchPeople,
  getPopularMovies,
  getTrending,
} from '../services/tmdb';
import { useProfile } from '../contexts/ProfileContext';
import type { Movie, Person } from '../types';

type SearchTab = 'movies' | 'tv' | 'people';

const TRENDING_SEARCHES = [
  'Avatar',
  'Inception',
  'Breaking Bad',
  'Marvel',
  'Stranger Things',
];

const GENRES = [
  { name: 'Action', id: 28 },
  { name: 'Comedy', id: 35 },
  { name: 'Sci-Fi', id: 878 },
  { name: 'Romance', id: 10749 },
  { name: 'Thriller', id: 53 },
  { name: 'Horror', id: 27 },
  { name: 'Documentary', id: 99 },
];

const SearchPage: React.FC = () => {
  const { isKidsActive } = useProfile();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') || '';

  const [inputVal, setInputVal] = useState(urlQuery);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [tvShows, setTvShows] = useState<Movie[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [recommended, setRecommended] = useState<Movie[]>([]);
  const [recLoading, setRecLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<SearchTab>('movies');

  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync internal input state if URL param changes externally
  useEffect(() => {
    setInputVal(urlQuery);
  }, [urlQuery]);

  // Load "Recommended For You" on mount
  useEffect(() => {
    let isMounted = true;
    const fetchRecommendations = async () => {
      setRecLoading(true);
      try {
        const [popRes, trendRes] = await Promise.all([
          getPopularMovies(1).catch(() => ({ results: [] })),
          getTrending('all', 'day').catch(() => ({ results: [] })),
        ]);

        if (!isMounted) return;

        const combined = [...(trendRes.results || []), ...(popRes.results || [])];
        const unique: Movie[] = [];
        combined.forEach((m) => {
          if (!unique.some((u) => u.id === m.id) && m.poster_path) {
            unique.push(m);
          }
        });

        const filtered = isKidsActive
          ? unique.filter(
              (m) => !m.adult && !m.genre_ids?.includes(27) && !m.genre_ids?.includes(53)
            )
          : unique;

        setRecommended(filtered.slice(0, 12));
      } catch (err) {
        console.error('[SearchPage] Failed to fetch recommendations:', err);
      } finally {
        if (isMounted) setRecLoading(false);
      }
    };

    fetchRecommendations();
    return () => {
      isMounted = false;
    };
  }, [isKidsActive]);

  // Core search logic
  const runSearch = useCallback(
    async (q: string) => {
      abortRef.current?.abort();

      const trimmed = q.trim();
      if (!trimmed) {
        setMovies([]);
        setTvShows([]);
        setPeople([]);
        setSearched(false);
        setLoading(false);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setSearched(true);

      try {
        const [moviesRes, tvRes, peopleRes] = await Promise.all([
          searchMovies(trimmed, 1, controller.signal),
          searchTV(trimmed, 1, controller.signal),
          searchPeople(trimmed, 1, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        const filteredMovies = isKidsActive
          ? moviesRes.results.filter(
              (m) => !m.adult && !m.genre_ids?.includes(27) && !m.genre_ids?.includes(53)
            )
          : moviesRes.results;

        const filteredTv = isKidsActive
          ? tvRes.results.filter(
              (m) => !m.adult && !m.genre_ids?.includes(27) && !m.genre_ids?.includes(80)
            )
          : tvRes.results;

        setMovies(filteredMovies);
        setTvShows(filteredTv);
        setPeople(peopleRes.results);
      } catch (err: unknown) {
        if (
          err instanceof Error &&
          (err.name === 'AbortError' || err.name === 'CanceledError')
        ) {
          return;
        }
        console.error('[SearchPage] search error:', err);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    },
    [isKidsActive]
  );

  // Debounced search on typing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (inputVal.trim()) {
        setSearchParams({ q: inputVal.trim() }, { replace: true });
        runSearch(inputVal);
      } else {
        setSearchParams({}, { replace: true });
        runSearch('');
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [inputVal, runSearch, setSearchParams]);

  // Clean up
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleChipClick = (term: string) => {
    setInputVal(term);
    setSearchParams({ q: term });
    runSearch(term);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    setInputVal('');
    setSearchParams({}, { replace: true });
    runSearch('');
    inputRef.current?.focus();
  };

  const TABS: { id: SearchTab; label: string }[] = [
    { id: 'movies', label: `Movies (${movies.length})` },
    { id: 'tv', label: `TV Shows (${tvShows.length})` },
    { id: 'people', label: `People (${people.length})` },
  ];

  const currentResults =
    activeTab === 'movies' ? movies : activeTab === 'tv' ? tvShows : [];

  return (
    <MainLayout>
      <div className="w-full flex-1 pt-3 sm:pt-5 pb-24 md:pb-16">
        <div className="w-full max-w-4xl mx-auto px-4 sm:px-6">

          {/* ── Pill-Shaped Search Input Bar ── */}
          <div className="relative w-full mb-7 sm:mb-8">
            <div className="relative flex items-center w-full h-[52px] sm:h-[56px] bg-[#1c1d25] border border-white/[0.12] rounded-full px-5 shadow-[0_4px_24px_rgba(0,0,0,0.6)] focus-within:border-white/30 focus-within:ring-2 focus-within:ring-white/10 transition-all">
              <FiSearch className="text-white/45 w-[20px] h-[20px] flex-shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Search for movies, tv shows, people..."
                className="w-full h-full bg-transparent text-white font-medium text-[15px] sm:text-base outline-none border-none ml-3 placeholder-white/40"
                autoComplete="off"
                spellCheck={false}
              />
              {inputVal && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0 cursor-pointer"
                  aria-label="Clear search"
                >
                  <FiX size={18} />
                </button>
              )}
            </div>
          </div>

          {/* ── Discovery State (When not actively searching) ── */}
          {!searched && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-8 sm:space-y-9"
            >
              {/* Section 1: Trending Searches */}
              <div>
                <div className="flex items-center gap-2.5 mb-3.5 sm:mb-4">
                  <FiTrendingUp className="text-[#e50914] w-[21px] h-[21px] flex-shrink-0" />
                  <h3 className="font-inter font-bold text-[18px] sm:text-[20px] text-white tracking-tight">
                    Trending Searches
                  </h3>
                </div>
                <div className="flex flex-wrap gap-x-2.5 gap-y-3 sm:gap-x-3 sm:gap-y-3.5">
                  {TRENDING_SEARCHES.map((term) => (
                    <button
                      key={term}
                      onClick={() => handleChipClick(term)}
                      className="h-[38px] sm:h-[42px] px-4 sm:px-5 inline-flex items-center justify-center rounded-full bg-[#1c1d25] hover:bg-[#272935] active:bg-[#303240] border border-white/[0.12] hover:border-white/25 text-white/90 hover:text-white text-[13.5px] sm:text-sm font-medium transition-all active:scale-95 cursor-pointer select-none shadow-sm"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 2: Browse by Genre */}
              <div>
                <div className="flex items-center gap-2.5 mb-3.5 sm:mb-4">
                  <FiSearch className="text-purple-400 w-[20px] h-[20px] flex-shrink-0" />
                  <h3 className="font-inter font-bold text-[18px] sm:text-[20px] text-white tracking-tight">
                    Browse by Genre
                  </h3>
                </div>
                <div className="flex flex-wrap gap-x-2.5 gap-y-3 sm:gap-x-3 sm:gap-y-3.5">
                  {GENRES.map((genre) => (
                    <button
                      key={genre.id}
                      onClick={() => handleChipClick(genre.name)}
                      className="h-[38px] sm:h-[42px] px-4 sm:px-5 inline-flex items-center justify-center rounded-full bg-[#1c1d25] hover:bg-[#272935] active:bg-[#303240] border border-white/[0.12] hover:border-white/25 text-white/90 hover:text-white text-[13.5px] sm:text-sm font-medium transition-all active:scale-95 cursor-pointer select-none shadow-sm"
                    >
                      {genre.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 3: Recommended For You */}
              <div>
                <h3 className="font-inter font-bold text-[18px] sm:text-[20px] text-white tracking-tight mb-4">
                  Recommended For You
                </h3>
                {recLoading ? (
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5 sm:gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <MovieCardSkeleton key={i} />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3.5 sm:gap-4">
                    {recommended.map((item) => (
                      <MovieCard
                        key={item.id}
                        movie={item}
                        mediaType={item.media_type === 'tv' ? 'tv' : 'movie'}
                      />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ── Active Search Results State ── */}
          {searched && (
            <div>
              {/* Category Tabs */}
              <div className="search-tabs mb-6">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`search-tab-btn ${
                      activeTab === t.id
                        ? 'search-tab-btn--active'
                        : 'search-tab-btn--inactive'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Loading Skeletons */}
              {loading && (
                <div className="search-grid">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <MovieCardSkeleton key={i} />
                  ))}
                </div>
              )}

              {/* Result List */}
              <AnimatePresence mode="wait">
                {!loading && (
                  <motion.div
                    key={activeTab}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="w-full"
                  >
                    {activeTab === 'people' ? (
                      <>
                        <div className="search-grid">
                          {people.map((person) => (
                            <div
                              key={person.id}
                              className="glass rounded-xl overflow-hidden cursor-pointer hover:border-cv-red/30 transition-all group"
                            >
                              <div className="aspect-square overflow-hidden">
                                <img
                                  src={getProfileUrl(person.profile_path, 'w185')}
                                  alt={person.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src =
                                      `https://api.dicebear.com/7.x/personas/svg?seed=${encodeURIComponent(person.name)}`;
                                  }}
                                />
                              </div>
                              <div className="p-2.5 sm:p-3">
                                <p className="font-semibold text-xs sm:text-sm truncate">{person.name}</p>
                                <p className="text-white/50 text-[11px] mt-0.5">
                                  {person.known_for_department}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                        {people.length === 0 && (
                          <div className="text-center py-14">
                            <div className="text-4xl mb-3">👤</div>
                            <p className="text-white/50 text-sm">No people found for "{inputVal}"</p>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="search-grid">
                          {currentResults.map((item) => (
                            <MovieCard
                              key={item.id}
                              movie={item}
                              mediaType={activeTab === 'movies' ? 'movie' : 'tv'}
                            />
                          ))}
                        </div>
                        {currentResults.length === 0 && (
                          <div className="text-center py-16">
                            <div className="text-4xl mb-4">🔍</div>
                            <p className="text-white/50 text-sm sm:text-base">
                              No {activeTab === 'movies' ? 'movies' : 'TV shows'} found for "{inputVal}"
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default SearchPage;
