import React, { useEffect, useState, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import HeroBanner from '../components/hero/HeroBanner';
import MovieRow from '../components/rows/MovieRow';
import { HeroBannerSkeleton } from '../components/common/Skeleton';
import { useProfile } from '../contexts/ProfileContext';
import { useFavorites } from '../contexts/FavoritesContext';
import {
  getTrending,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getPopularTV,
  getMoviesByGenre,
  getTopRatedTV,
  getMovieRecommendations,
  getKidsMovies,
} from '../services/tmdb';
import type { Movie } from '../types';
import { FiShield } from 'react-icons/fi';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType?: 'movie' | 'tv';
}

const HomePage: React.FC = () => {
  const { activeProfile } = useProfile();
  const { favorites } = useFavorites();

  const [heroMovies, setHeroMovies] = useState<Movie[]>([]);
  const [heroLoading, setHeroLoading] = useState(true);
  const [rows, setRows] = useState<RowData[]>([]);

  const isKids = Boolean(activeProfile?.isKidsProfile);

  const updateRow = useCallback((index: number, movies: Movie[], loading = false) => {
    setRows((prev) => {
      const next = [...prev];
      if (next[index]) {
        next[index] = { ...next[index], movies, loading };
      }
      return next;
    });
  }, []);

  useEffect(() => {
    setHeroLoading(true);

    if (isKids) {
      // ── Kids Profile Experience ──
      // Hero: Top family & animated movies
      getKidsMovies(1)
        .then((d) => setHeroMovies(d.results.slice(0, 5)))
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const kidsRows: RowData[] = [
        { title: '🎈 Top Picks for Kids', movies: [], loading: true },
        { title: '🎨 Animated Wonders', movies: [], loading: true },
        { title: '🧸 Family Adventures', movies: [], loading: true },
        { title: '😂 Fun & Comedy', movies: [], loading: true },
        { title: '✨ Magical Fantasy', movies: [], loading: true },
        { title: '🚀 Kids Sci-Fi & Fun', movies: [], loading: true },
      ];
      setRows(kidsRows);

      const fetches: Array<[number, Promise<{ results: Movie[] }>]> = [
        [0, getKidsMovies(2)],
        [1, getMoviesByGenre(16)], // Animation
        [2, getMoviesByGenre(10751)], // Family
        [3, getMoviesByGenre(35)], // Comedy
        [4, getMoviesByGenre(14)], // Fantasy
        [5, getMoviesByGenre(878)], // Sci-Fi
      ];

      fetches.forEach(([index, promise]) => {
        promise
          .then((d) => updateRow(index, d.results.filter((m) => !m.adult)))
          .catch(() => updateRow(index, []));
      });
    } else {
      // ── Regular Profile Experience ──
      const profileName = activeProfile?.name || 'You';

      getTrending('movie', 'week')
        .then((d) => setHeroMovies(d.results.slice(0, 5)))
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      // Build row structure including personalized recommendations
      const initialRows: RowData[] = [
        { title: `✨ Recommended for ${profileName}`, movies: [], loading: true },
        { title: '🔥 Trending Today', movies: [], loading: true },
        { title: '📈 Trending Week', movies: [], loading: true },
        { title: '🎬 Popular Movies', movies: [], loading: true },
        { title: '⭐ Top Rated', movies: [], loading: true },
        { title: '🆕 Upcoming Releases', movies: [], loading: true },
        { title: '📺 Popular TV Shows', movies: [], loading: true, mediaType: 'tv' },
        { title: '💥 Action & Thrills', movies: [], loading: true },
        { title: '🌋 Adventure', movies: [], loading: true },
        { title: '🚀 Sci-Fi & Cyberpunk', movies: [], loading: true },
        { title: '😂 Comedy', movies: [], loading: true },
        { title: '🎭 Drama', movies: [], loading: true },
        { title: '😱 Horror', movies: [], loading: true },
        { title: '💕 Romance', movies: [], loading: true },
        { title: '🎨 Animation', movies: [], loading: true },
        { title: '⭐ Top Rated TV', movies: [], loading: true, mediaType: 'tv' },
      ];
      setRows(initialRows);

      // Personalized recommendation: based on active profile's My List or name
      const recPromise: Promise<{ results: Movie[] }> =
        favorites.length > 0
          ? getMovieRecommendations(favorites[0].movieId)
          : profileName.toLowerCase().includes('action')
          ? getMoviesByGenre(28)
          : profileName.toLowerCase().includes('family')
          ? getMoviesByGenre(10751)
          : getTrending('movie', 'day');

      const fetches: Array<[number, Promise<{ results: Movie[] }>]> = [
        [0, recPromise],
        [1, getTrending('all', 'day')],
        [2, getTrending('all', 'week')],
        [3, getPopularMovies()],
        [4, getTopRatedMovies()],
        [5, getUpcomingMovies()],
        [6, getPopularTV()],
        [7, getMoviesByGenre(28)],
        [8, getMoviesByGenre(12)],
        [9, getMoviesByGenre(878)],
        [10, getMoviesByGenre(35)],
        [11, getMoviesByGenre(18)],
        [12, getMoviesByGenre(27)],
        [13, getMoviesByGenre(10749)],
        [14, getMoviesByGenre(16)],
        [15, getTopRatedTV()],
      ];

      fetches.forEach(([index, promise]) => {
        promise
          .then((d) => updateRow(index, d.results))
          .catch(() => updateRow(index, []));
      });
    }
  }, [isKids, activeProfile?.profileId, activeProfile?.name, favorites, updateRow]);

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

        {/* Movie Row Sections: 44px gap desktop (40-48px), 32px gap mobile (28-36px) */}
        <div className="relative z-10 mt-3 sm:mt-4 flex flex-col gap-8 md:gap-11 pb-16">
          {rows.map((row, i) => (
            <MovieRow
              key={`${row.title}-${i}-${activeProfile?.profileId}`}
              title={row.title}
              movies={row.movies}
              loading={row.loading}
              mediaType={(row.mediaType as 'movie' | 'tv') || 'movie'}
              isRecommended={i === 0 || row.title.includes('Recommended')}
            />
          ))}
        </div>
      </div>
    </MainLayout>
  );
};

export default HomePage;
