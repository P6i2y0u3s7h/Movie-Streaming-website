import React, { useEffect, useState, useCallback } from 'react';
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
  getNowPlayingMovies,
  getMoviesByGenre,
  getKidsMovies,
  getMovieRecommendations,
  getMovieSimilar,
} from '../services/tmdb';
import type { Movie, FavoriteItem, WatchHistoryItem } from '../types';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType: 'movie';
  isRecommended?: boolean;
}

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

  return (
    <MainLayout hero>
      {/* ── Top Hero Banner (Rotating Featured Movies) ── */}
      {heroLoading && heroMovies.length === 0 ? (
        <HeroBannerSkeleton />
      ) : heroMovies.length > 0 ? (
        <HeroBanner movies={heroMovies} mediaType="movie" />
      ) : null}

      {/* ── Horizontal Movie Carousels (Trending, Popular, Blockbusters, Recommended, Genres) ── */}
      <div className="relative z-10 -mt-16 sm:-mt-24 space-y-2 sm:space-y-4 pb-16">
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
    </MainLayout>
  );
};

export default MoviesPage;
