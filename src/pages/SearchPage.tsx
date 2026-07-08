import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiSearch, FiX } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import MovieCard from '../components/cards/MovieCard';
import { MovieCardSkeleton } from '../components/common/Skeleton';
import { searchMovies, searchTV, searchPeople, getPosterUrl, getProfileUrl } from '../services/tmdb';
import { debounce } from '../utils';
import type { Movie, Person } from '../types';

type SearchTab = 'movies' | 'tv' | 'people';

const SearchPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>('movies');
  const [movies, setMovies] = useState<Movie[]>([]);
  const [tvShows, setTvShows] = useState<Movie[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setMovies([]); setTvShows([]); setPeople([]);
      setSearched(false);
      return;
    }
    setLoading(true);
    setSearched(true);
    try {
      const [moviesRes, tvRes, peopleRes] = await Promise.all([
        searchMovies(q),
        searchTV(q),
        searchPeople(q),
      ]);
      setMovies(moviesRes.results);
      setTvShows(tvRes.results);
      setPeople(peopleRes.results);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  const debouncedSearch = useCallback(debounce((q: unknown) => performSearch(q as string), 500), [performSearch]);

  useEffect(() => {
    if (initialQuery) performSearch(initialQuery);
    inputRef.current?.focus();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    debouncedSearch(val);
    if (val) navigate(`/search?q=${encodeURIComponent(val)}`, { replace: true });
    else navigate('/search', { replace: true });
  };

  const clearSearch = () => {
    setQuery('');
    setMovies([]); setTvShows([]); setPeople([]);
    setSearched(false);
    navigate('/search', { replace: true });
    inputRef.current?.focus();
  };

  const tabCounts = {
    movies: movies.length,
    tv: tvShows.length,
    people: people.length,
  };

  const TABS: { id: SearchTab; label: string }[] = [
    { id: 'movies', label: `Movies (${tabCounts.movies})` },
    { id: 'tv', label: `TV Shows (${tabCounts.tv})` },
    { id: 'people', label: `People (${tabCounts.people})` },
  ];

  const currentResults = activeTab === 'movies' ? movies : activeTab === 'tv' ? tvShows : [];

  return (
    <MainLayout>
      <div className="pt-24 pb-16 px-4 md:px-8 max-w-screen-2xl mx-auto">
        {/* Search Header */}
        <div className="mb-8 max-w-2xl mx-auto">
          <h1 className="font-inter font-black text-2xl md:text-3xl mb-4 text-center">
            {searched ? `Results for "${query}"` : 'Search'}
          </h1>

          <div className="relative">
            <FiSearch size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
            <input
              ref={inputRef}
              id="search-input"
              type="text"
              value={query}
              onChange={handleChange}
              placeholder="Search movies, TV shows, people..."
              className="input-dark !pl-12 !pr-12 !py-4 text-base"
            />
            {query && (
              <button onClick={clearSearch}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors">
                <FiX size={18} />
              </button>
            )}
          </div>
        </div>

        {/* Tabs */}
        {searched && (
          <div className="flex items-center gap-1 glass rounded-xl p-1 w-fit mb-6">
            {TABS.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeTab === t.id ? 'bg-cv-red text-white' : 'text-white/60 hover:text-white'
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {Array.from({ length: 12 }).map((_, i) => <MovieCardSkeleton key={i} />)}
          </div>
        )}

        {/* Results */}
        <AnimatePresence mode="wait">
          {!loading && searched && (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {activeTab === 'people' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {people.map(person => (
                    <div key={person.id} className="glass rounded-xl overflow-hidden cursor-pointer hover:border-cv-red/30 transition-all group">
                      <div className="aspect-square overflow-hidden">
                        <img
                          src={getProfileUrl(person.profile_path, 'w185')}
                          alt={person.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'https://api.dicebear.com/7.x/personas/svg?seed=' + person.name;
                          }}
                        />
                      </div>
                      <div className="p-3">
                        <p className="font-semibold text-sm truncate">{person.name}</p>
                        <p className="text-white/50 text-xs mt-0.5">{person.known_for_department}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
                  {currentResults.map((item) => (
                    <MovieCard key={item.id} movie={item} mediaType={activeTab === 'movies' ? 'movie' : 'tv'} />
                  ))}
                </div>
              )}

              {currentResults.length === 0 && activeTab !== 'people' && (
                <div className="text-center py-16">
                  <div className="text-4xl mb-4">🔍</div>
                  <p className="text-white/50">No {activeTab} found for "{query}"</p>
                </div>
              )}
              {people.length === 0 && activeTab === 'people' && (
                <div className="text-center py-16">
                  <div className="text-4xl mb-4">👤</div>
                  <p className="text-white/50">No people found for "{query}"</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state */}
        {!searched && !loading && (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🎬</div>
            <h2 className="text-xl font-semibold mb-2">What are you in the mood for?</h2>
            <p className="text-white/40 text-sm">Search for movies, TV shows, or your favorite actors</p>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default SearchPage;
