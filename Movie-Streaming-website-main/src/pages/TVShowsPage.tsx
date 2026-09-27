import React, { useEffect, useState, useRef, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import MovieCard from '../components/cards/MovieCard';
import { MovieCardSkeleton, HeroBannerSkeleton } from '../components/common/Skeleton';
import HeroBanner from '../components/hero/HeroBanner';
import { useProfile } from '../contexts/ProfileContext';
import { getPopularTV, getTopRatedTV, getAiringToday, getTVsByGenre } from '../services/tmdb';
import { TV_GENRES } from '../utils';
import type { Movie } from '../types';

const TV_FILTER_GENRES = Object.entries(TV_GENRES).slice(0, 8);

const TVShowsPage: React.FC = () => {
  const { isKidsActive } = useProfile();
  const [activeTab, setActiveTab] = useState<'popular' | 'top_rated' | 'airing_today'>('popular');
  const [shows, setShows] = useState<Movie[]>([]);
  const [heroShows, setHeroShows] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<number | undefined>();
  const loaderRef = useRef<HTMLDivElement>(null);

  const fetchShows = useCallback(async (p: number, reset = false) => {
    setLoading(true);
    try {
      let data;
      if (selectedGenre) {
        data = await getTVsByGenre(selectedGenre, p);
      } else {
        const fns = {
          popular: getPopularTV,
          top_rated: getTopRatedTV,
          airing_today: getAiringToday,
        };
        data = await fns[activeTab](p);
      }

      // Filter mature content for Kids profile
      const filtered = isKidsActive
        ? data.results.filter(
            (m: Movie) => !m.adult && !m.genre_ids?.includes(27) && !m.genre_ids?.includes(80)
          )
        : data.results;

      if (reset) {
        setShows(filtered);
        setHeroShows(filtered.slice(0, 5));
      } else {
        setShows(prev => [...prev, ...filtered]);
      }
      setHasMore(p < data.total_pages && p < 15);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [activeTab, selectedGenre, isKidsActive]);

  useEffect(() => {
    setPage(1);
    fetchShows(1, true);
  }, [fetchShows]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          const next = page + 1;
          setPage(next);
          fetchShows(next);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, loading, page, fetchShows]);

  return (
    <MainLayout hero>
      {loading && heroShows.length === 0 ? (
        <HeroBannerSkeleton />
      ) : heroShows.length > 0 ? (
        <HeroBanner movies={heroShows} mediaType="tv" />
      ) : null}

      <div className="cv-container pt-6 sm:pt-8 pb-4 sm:pb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-3.5 sm:mb-4">
          <h1 className="font-inter font-black text-xl sm:text-2xl md:text-3xl">TV Shows</h1>
          <div className="flex items-center gap-1 glass rounded-xl p-1">
            {[
              { id: 'popular', label: 'Popular' },
              { id: 'top_rated', label: 'Top Rated' },
              { id: 'airing_today', label: 'Airing Today' },
            ].map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  activeTab === t.id ? 'bg-cv-red text-white' : 'text-white/60 hover:text-white'
                }`}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Genre filter chips */}
        <div className="flex flex-wrap gap-2 mb-4 sm:mb-5">
          <button onClick={() => setSelectedGenre(undefined)}
            className={`chip cursor-pointer ${!selectedGenre ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''}`}>
            All
          </button>
          {TV_FILTER_GENRES.map(([id, name]) => (
            <button key={id} onClick={() => setSelectedGenre(Number(id))}
              className={`chip cursor-pointer ${selectedGenre === Number(id) ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''}`}>
              {name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5 md:gap-6">
          {shows.map((show) => (
            <MovieCard key={`${show.id}-tv`} movie={show} mediaType="tv" />
          ))}
          {loading && Array.from({ length: 12 }).map((_, i) => <MovieCardSkeleton key={i} />)}
        </div>
        <div ref={loaderRef} className="h-8" />
        {!hasMore && shows.length > 0 && (
          <p className="text-center text-white/30 text-xs sm:text-sm py-4">You've seen it all! 📺</p>
        )}
      </div>
    </MainLayout>
  );
};

export default TVShowsPage;
