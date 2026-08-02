import React, { useEffect, useState, useCallback } from 'react';
import MainLayout from '../layouts/MainLayout';
import HeroBanner from '../components/hero/HeroBanner';
import MovieRow from '../components/rows/MovieRow';
import { HeroBannerSkeleton } from '../components/common/Skeleton';
import {
  getTrending,
  getPopularMovies,
  getTopRatedMovies,
  getUpcomingMovies,
  getPopularTV,
  getMoviesByGenre,
  getTopRatedTV,
} from '../services/tmdb';
import type { Movie } from '../types';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType?: 'movie' | 'tv';
}

const HomePage: React.FC = () => {
  const [heroMovies, setHeroMovies] = useState<Movie[]>([]);
  const [heroLoading, setHeroLoading] = useState(true);
  const [rows, setRows] = useState<RowData[]>([
    { title: '🔥 Trending Now', movies: [], loading: true },
    { title: '🎬 Popular Movies', movies: [], loading: true },
    { title: '⭐ Top Rated', movies: [], loading: true },
    { title: '🆕 Upcoming', movies: [], loading: true },
    { title: '📺 Popular TV Shows', movies: [], loading: true, mediaType: 'tv' },
    { title: '💥 Action', movies: [], loading: true },
    { title: '🌋 Adventure', movies: [], loading: true },
    { title: '😂 Comedy', movies: [], loading: true },
    { title: '🎭 Drama', movies: [], loading: true },
    { title: '😱 Horror', movies: [], loading: true },
    { title: '🚀 Sci-Fi', movies: [], loading: true },
    { title: '💕 Romance', movies: [], loading: true },
    { title: '🎨 Animation', movies: [], loading: true },
    { title: '📽️ Documentary', movies: [], loading: true },
    { title: '⭐ Top Rated TV', movies: [], loading: true, mediaType: 'tv' },
  ]);

  const updateRow = useCallback((index: number, movies: Movie[], loading = false) => {
    setRows(prev => {
      const next = [...prev];
      next[index] = { ...next[index], movies, loading };
      return next;
    });
  }, []);

  useEffect(() => {
    getTrending('movie', 'week')
      .then(d => setHeroMovies(d.results.slice(0, 5)))
      .catch(console.error)
      .finally(() => setHeroLoading(false));

    const fetches: Array<[number, Promise<{ results: Movie[] }>]> = [
      [0, getTrending('all', 'week')],
      [1, getPopularMovies()],
      [2, getTopRatedMovies()],
      [3, getUpcomingMovies()],
      [4, getPopularTV()],
      [5, getMoviesByGenre(28)],
      [6, getMoviesByGenre(12)],
      [7, getMoviesByGenre(35)],
      [8, getMoviesByGenre(18)],
      [9, getMoviesByGenre(27)],
      [10, getMoviesByGenre(878)],
      [11, getMoviesByGenre(10749)],
      [12, getMoviesByGenre(16)],
      [13, getMoviesByGenre(99)],
      [14, getTopRatedTV()],
    ];

    fetches.forEach(([index, promise]) => {
      promise
        .then(d => updateRow(index, d.results))
        .catch(() => updateRow(index, []));
    });
  }, [updateRow]);

  return (
    <MainLayout hero>
      <div className="page-enter">
        {/* Hero Banner */}
        {heroLoading ? (
          <HeroBannerSkeleton />
        ) : (
          <HeroBanner movies={heroMovies} mediaType="movie" />
        )}

        {/* Movie Row Sections */}
        <div className="relative z-10 pt-6 pb-24">
          {rows.map((row, i) => (
            <MovieRow
              key={`${row.title}-${i}`}
              title={row.title}
              movies={row.movies}
              loading={row.loading}
              mediaType={(row.mediaType as 'movie' | 'tv') || 'movie'}
            />
          ))}
        </div>
      </div>
    </MainLayout>
  );
};

export default HomePage;
