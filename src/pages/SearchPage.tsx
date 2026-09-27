import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import MainLayout from '../layouts/MainLayout';
import MovieCard from '../components/cards/MovieCard';
import { MovieCardSkeleton } from '../components/common/Skeleton';
import { getProfileUrl } from '../services/tmdb';
import { searchMovies, searchTV, searchPeople } from '../services/tmdb';
import { useProfile } from '../contexts/ProfileContext';
import type { Movie, Person } from '../types';

type SearchTab = 'movies' | 'tv' | 'people';

const SearchPage: React.FC = () => {
  const { isKidsActive } = useProfile();
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  // ── Result state ─────────────────────────────────────────────────────────
  const [movies, setMovies] = useState<Movie[]>([]);
  const [tvShows, setTvShows] = useState<Movie[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeTab, setActiveTab] = useState<SearchTab>('movies');

  const abortRef = useRef<AbortController | null>(null);

  // ── Core search logic ─────────────────────────────────────────────────────
  const runSearch = useCallback(
    async (q: string) => {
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
    },
    [isKidsActive]
  );

  // ── Trigger search whenever query param changes or on mount ───────────────
  useEffect(() => {
    runSearch(query);
  }, [query, runSearch]);

  // ── Cleanup on unmount ────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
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
      <div className="search-page-container">
        <div className="search-content-container">

          {/* ── Tabs (Shown when query searched) ── */}
          {searched && (
            <div className="search-tabs">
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
          )}

          {/* ── Loading skeletons ── */}
          {loading && (
            <div className="search-grid">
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
                className="w-full"
              >
                {/* People grid */}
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
                        <p className="text-white/50 text-sm">No people found for "{query}"</p>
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
      </div>
    </MainLayout>
  );
};

export default SearchPage;
