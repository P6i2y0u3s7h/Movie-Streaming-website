import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import MainLayout from '../layouts/MainLayout';
import SearchBar from '../components/search/SearchBar';
import MovieCard from '../components/cards/MovieCard';
import { MovieCardSkeleton } from '../components/common/Skeleton';
import { getProfileUrl } from '../services/tmdb';
import { searchMovies, searchTV, searchPeople } from '../services/tmdb';
import { useProfile } from '../contexts/ProfileContext';
import type { Movie, Person } from '../types';

type SearchTab = 'movies' | 'tv' | 'people';

const DEBOUNCE_MS = 400;

const SearchPage: React.FC = () => {
  const { isKidsActive } = useProfile();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // ── Query state ──────────────────────────────────────────────────────────
  const [query, setQuery] = useState(() => searchParams.get('q') || '');

  // ── Result state ─────────────────────────────────────────────────────────
  const [movies, setMovies] = useState<Movie[]>([]);
  const [tvShows, setTvShows] = useState<Movie[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<SearchTab>('movies');

  /**
   * AbortController ref — keeps track of the *current* in-flight request group.
   * On every new search we abort the previous one, preventing stale responses
   * from overwriting fresh state.
   */
  const abortRef = useRef<AbortController | null>(null);

  /**
   * Debounce timer ref — stored in a ref (not state) so re-renders never
   * reset or create a new closure around the timer ID.
   */
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Core search logic ─────────────────────────────────────────────────────
  const runSearch = useCallback(async (q: string) => {
    // Cancel any in-flight requests from the previous query
    abortRef.current?.abort();

    if (!q.trim()) {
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
        searchMovies(q, 1, controller.signal),
        searchTV(q, 1, controller.signal),
        searchPeople(q, 1, controller.signal),
      ]);

      // Guard: if this request was already aborted, don't update state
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
      // Axios wraps DOMException AbortError — ignore it silently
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
  }, [isKidsActive]);

  // ── Debounced handler — stable across renders via refs ─────────────────────
  const handleQueryChange = useCallback(
    (val: string) => {
      setQuery(val);

      // Update URL without navigation history entry
      if (val.trim()) {
        navigate(`/search?q=${encodeURIComponent(val.trim())}`, { replace: true });
      } else {
        navigate('/search', { replace: true });
      }

      // Clear any pending debounce timer
      if (debounceRef.current !== null) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        runSearch(val);
      }, DEBOUNCE_MS);
    },
    [navigate, runSearch],
  );

  // ── Clear handler ─────────────────────────────────────────────────────────
  const handleClear = useCallback(() => {
    // Cancel pending debounce
    if (debounceRef.current !== null) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    // Cancel in-flight requests
    abortRef.current?.abort();
    abortRef.current = null;

    setQuery('');
    setMovies([]);
    setTvShows([]);
    setPeople([]);
    setSearched(false);
    setLoading(false);
    navigate('/search', { replace: true });
  }, [navigate]);

  // ── On mount: run initial query from URL (e.g. navigated from Navbar search) ─
  useEffect(() => {
    const q = searchParams.get('q') || '';
    if (q) {
      setQuery(q);
      runSearch(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // intentionally only on mount

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) clearTimeout(debounceRef.current);
      abortRef.current?.abort();
    };
  }, []);

  // ── Tab counts ───────────────────────────────────────────────────────────
  const TABS: { id: SearchTab; label: string }[] = [
    { id: 'movies', label: `Movies (${movies.length})` },
    { id: 'tv', label: `TV Shows (${tvShows.length})` },
    { id: 'people', label: `People (${people.length})` },
  ];

  const currentResults =
    activeTab === 'movies' ? movies : activeTab === 'tv' ? tvShows : [];

  return (
    <MainLayout>
      <div className="cv-container pt-5 sm:pt-6 pb-16 flex-1">

        {/* ── Search Header ── */}
        <div className="mb-6 max-w-2xl mx-auto">
          <h1 className="font-inter font-black text-xl sm:text-2xl md:text-3xl mb-4 text-center">
            {searched && query ? (
              <>Results for <span className="text-cv-red">"{query}"</span></>
            ) : (
              'Search'
            )}
          </h1>

          <SearchBar
            value={query}
            onChange={handleQueryChange}
            onClear={handleClear}
            loading={loading}
            autoFocus
          />
        </div>

        {/* ── Tab Selector ── */}
        {searched && (
          <div className="flex items-center gap-1 glass rounded-xl p-1 w-fit mb-5">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all ${
                  activeTab === t.id
                    ? 'bg-cv-red text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* ── Loading skeletons ── */}
        {loading && (
          <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* ── Results ── */}
        <AnimatePresence mode="wait">
          {!loading && searched && (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {/* People grid */}
              {activeTab === 'people' ? (
                <>
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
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
                      <p className="text-white/50 text-sm">No people found for "{query}"</p>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5 sm:gap-3.5 md:gap-4">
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
                      <p className="text-white/50">
                        No {activeTab} found for "{query}"
                      </p>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Empty / Welcome state ── */}
        {!searched && !loading && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🎬</div>
            <h2 className="text-xl font-semibold mb-2">What are you in the mood for?</h2>
            <p className="text-white/40 text-sm">
              Search for movies, TV shows, or your favourite actors
            </p>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default SearchPage;
