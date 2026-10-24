import React, { useEffect, useState, useRef, useCallback } from 'react';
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
  getPopularTV,
  getTopRatedTV,
  getAiringToday,
  getTVsByGenre,
  getTVRecommendations,
  getTVSimilar,
} from '../services/tmdb';
import { TV_GENRES } from '../utils';
import type { Movie, FavoriteItem, WatchHistoryItem } from '../types';

interface RowData {
  title: string;
  movies: Movie[];
  loading: boolean;
  mediaType: 'tv';
  isRecommended?: boolean;
}

const TV_FILTER_GENRES = Object.entries(TV_GENRES).slice(0, 10);

const fetchPersonalizedTVRecommendations = async (
  favorites: FavoriteItem[],
  history: WatchHistoryItem[],
  isKids: boolean
): Promise<Movie[]> => {
  const candidates: number[] = [];

  if (Array.isArray(favorites)) {
    for (const f of favorites) {
      const id = Number(f.movieId);
      if (id && !isNaN(id) && f.mediaType === 'tv') {
        candidates.push(id);
      }
    }
  }

  if (Array.isArray(history)) {
    for (const h of history) {
      const id = Number(h.movieId);
      if (id && !isNaN(id) && h.mediaType === 'tv' && !candidates.includes(id)) {
        candidates.push(id);
      }
    }
  }

  const collected: Movie[] = [];
  const candidateIds = new Set(candidates);

  for (const id of candidates.slice(0, 4)) {
    try {
      const data = await getTVRecommendations(id).catch(() => null);
      const results =
        data?.results || (await getTVSimilar(id).catch(() => null))?.results || [];
      for (const m of results) {
        if (m && m.id && !candidateIds.has(m.id) && (m.poster_path || m.backdrop_path)) {
          if (!collected.some((ex) => ex.id === m.id)) {
            if (isKids && (m.adult || m.genre_ids?.includes(27) || m.genre_ids?.includes(80))) {
              continue;
            }
            collected.push({ ...m, media_type: 'tv' });
          }
        }
      }
      if (collected.length >= 15) break;
    } catch {
      // Continue next candidate
    }
  }

  if (collected.length >= 6) return collected;

  // Fallback: high-rated curated TV series
  try {
    const top = await getTopRatedTV(1);
    if (top?.results) {
      for (const m of top.results) {
        if (m && m.id && (m.poster_path || m.backdrop_path)) {
          if (!collected.some((ex) => ex.id === m.id)) {
            if (isKids && (m.adult || m.genre_ids?.includes(27) || m.genre_ids?.includes(80))) {
              continue;
            }
            collected.push({ ...m, media_type: 'tv' });
          }
        }
      }
    }
  } catch {
    // ignore
  }

  return collected;
};

const TVShowsPage: React.FC = () => {
  const { activeProfile, isKidsActive } = useProfile();
  const { favorites } = useFavorites();
  const { history } = useWatchHistory();

  // Hero banner state
  const [heroShows, setHeroShows] = useState<Movie[]>([]);
  const [heroLoading, setHeroLoading] = useState(true);

  // Horizontal series rows
  const [rows, setRows] = useState<RowData[]>([]);

  // Explore grid state
  const [activeTab, setActiveTab] = useState<'popular' | 'top_rated' | 'airing_today'>('popular');
  const [gridShows, setGridShows] = useState<Movie[]>([]);
  const [gridLoading, setGridLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [selectedGenre, setSelectedGenre] = useState<number | undefined>();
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
      getTVsByGenre(10762, 1)
        .then((d) => {
          const clean = d.results.filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'tv' as const }));
          setHeroShows(clean.slice(0, 5));
        })
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const kidsRows: RowData[] = [
        { title: '🎈 Top Series for Kids', movies: [], loading: true, mediaType: 'tv' },
        { title: '🎨 Animated TV Adventures', movies: [], loading: true, mediaType: 'tv' },
        { title: '🧸 Family TV Favorites', movies: [], loading: true, mediaType: 'tv' },
        { title: '😂 Fun & Comedy Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '✨ Fantasy & Magic', movies: [], loading: true, mediaType: 'tv' },
      ];
      setRows(kidsRows);

      const fetches: Array<[number, Promise<{ results: Movie[] }>]> = [
        [0, getTVsByGenre(10762, 1)], // Kids
        [1, getTVsByGenre(16, 1)], // Animation
        [2, getTVsByGenre(10751, 1)], // Family
        [3, getTVsByGenre(35, 1)], // Comedy
        [4, getTVsByGenre(10765, 1)], // Sci-Fi & Fantasy
      ];

      fetches.forEach(([index, promise]) => {
        promise
          .then((d) =>
            updateRow(
              index,
              d.results.filter((m) => !m.adult).map((m) => ({ ...m, media_type: 'tv' as const }))
            )
          )
          .catch(() => updateRow(index, []));
      });
    } else {
      // Regular Experience: Trending, Popular, Verse Originals, Recommended, etc.
      getTrending('tv', 'week')
        .then((d) => {
          const list = (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }));
          setHeroShows(list.slice(0, 5));
        })
        .catch(console.error)
        .finally(() => setHeroLoading(false));

      const initialRows: RowData[] = [
        { title: `✨ Recommended Series for ${profileName}`, movies: [], loading: true, mediaType: 'tv', isRecommended: true },
        { title: '🔥 Trending Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '⭐ Popular Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '🎬 Verse Originals', movies: [], loading: true, mediaType: 'tv' },
        { title: '🌟 Top Rated Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '📺 Airing Today & New Episodes', movies: [], loading: true, mediaType: 'tv' },
        { title: '💥 Action & Adventure Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '🚀 Sci-Fi & Fantasy Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '😂 Comedy Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '🎭 Crime & Drama Series', movies: [], loading: true, mediaType: 'tv' },
        { title: '🎨 Animation & Anime', movies: [], loading: true, mediaType: 'tv' },
      ];
      setRows(initialRows);

      // Row 0: Personalized recommendations
      fetchPersonalizedTVRecommendations(favorites, history, false).then((recs) => {
        updateRow(0, recs);
      });

      // Row 1: Trending Series
      getTrending('tv', 'week')
        .then((d) => updateRow(1, (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }))))
        .catch(() => updateRow(1, []));

      // Row 2: Popular Series
      getPopularTV(1)
        .then((d) => updateRow(2, (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }))))
        .catch(() => updateRow(2, []));

      // Row 3: Verse Originals (Curated prestige series from top rated)
      getTopRatedTV(1)
        .then((d) => updateRow(3, (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }))))
        .catch(() => updateRow(3, []));

      // Row 4: Top Rated Series (page 2)
      getTopRatedTV(2)
        .then((d) => updateRow(4, (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }))))
        .catch(() => updateRow(4, []));

      // Row 5: Airing Today & New Releases
      getAiringToday(1)
        .then((d) => updateRow(5, (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }))))
        .catch(() => updateRow(5, []));

      // Genre Rows
      const genreFetches: Array<[number, number]> = [
        [6, 10759], // Action & Adventure
        [7, 10765], // Sci-Fi & Fantasy
        [8, 35],    // Comedy
        [9, 18],    // Drama
        [10, 16],   // Animation
      ];

      genreFetches.forEach(([index, genreId]) => {
        getTVsByGenre(genreId, 1)
          .then((d) => updateRow(index, (d.results || []).map((m) => ({ ...m, media_type: 'tv' as const }))))
          .catch(() => updateRow(index, []));
      });
    }
  }, [isKids, profileName, favorites, history, updateRow]);

  // 2. Fetch Explore Grid Series (with infinite scroll)
  const fetchGridShows = useCallback(
    async (p: number, reset = false) => {
      setGridLoading(true);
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

        const filtered = isKids
          ? (data.results || []).filter(
              (m: Movie) => !m.adult && !m.genre_ids?.includes(27) && !m.genre_ids?.includes(80)
            )
          : data.results || [];

        const tagged = filtered.map((m: Movie) => ({ ...m, media_type: 'tv' as const }));

        if (reset) {
          setGridShows(tagged);
        } else {
          setGridShows((prev) => [...prev, ...tagged]);
        }
        setHasMore(p < data.total_pages && p < 15);
      } catch (e) {
        console.error(e);
      } finally {
        setGridLoading(false);
      }
    },
    [activeTab, selectedGenre, isKids]
  );

  useEffect(() => {
    setPage(1);
    fetchGridShows(1, true);
  }, [fetchGridShows]);

  // Infinite scroll observer for Explore grid
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !gridLoading) {
          const next = page + 1;
          setPage(next);
          fetchGridShows(next);
        }
      },
      { threshold: 0.1 }
    );
    if (loaderRef.current) observer.observe(loaderRef.current);
    return () => observer.disconnect();
  }, [hasMore, gridLoading, page, fetchGridShows]);

  return (
    <MainLayout hero>
      {/* ── Top Hero Banner (Rotating TV Series) ── */}
      {heroLoading && heroShows.length === 0 ? (
        <HeroBannerSkeleton />
      ) : heroShows.length > 0 ? (
        <HeroBanner movies={heroShows} mediaType="tv" />
      ) : null}

      {/* ── Horizontal Series Carousels (Trending, Popular, Verse Originals, Recommended) ── */}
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

      {/* ── Explore All TV Series (Filterable Grid & Infinite Scroll) ── */}
      <div className="cv-container pt-4 pb-16">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-5 border-t border-white/[0.08] pt-8">
          <div>
            <h2 className="font-inter font-black text-xl sm:text-2xl md:text-3xl text-white">
              Explore All TV Series
            </h2>
            <p className="text-white/50 text-xs sm:text-sm mt-0.5">
              Browse the complete CineVault television library by category and popularity.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 glass rounded-xl p-1 self-stretch sm:self-auto justify-center">
            {[
              { id: 'popular', label: 'Popular' },
              { id: 'top_rated', label: 'Top Rated' },
              { id: 'airing_today', label: 'Airing Today' },
            ].map((t) => (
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

        {/* Genre Filter Chips */}
        <div className="flex flex-wrap gap-2 mb-6">
          <button
            onClick={() => setSelectedGenre(undefined)}
            className={`chip cursor-pointer ${
              !selectedGenre ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''
            }`}
          >
            All Genres
          </button>
          {TV_FILTER_GENRES.map(([id, name]) => (
            <button
              key={id}
              onClick={() => setSelectedGenre(Number(id))}
              className={`chip cursor-pointer ${
                selectedGenre === Number(id) ? 'bg-cv-red/30 border-cv-red/50 text-white' : ''
              }`}
            >
              {name}
            </button>
          ))}
        </div>

        {/* TV Grid */}
        <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-5 md:gap-6">
          {gridShows.map((show) => (
            <MovieCard key={`${show.id}-tv-grid`} movie={show} mediaType="tv" />
          ))}
          {gridLoading &&
            Array.from({ length: 12 }).map((_, i) => <MovieCardSkeleton key={i} />)}
        </div>

        <div ref={loaderRef} className="h-8" />
        {!hasMore && gridShows.length > 0 && (
          <p className="text-center text-white/30 text-xs sm:text-sm py-6">
            You've explored all available series! 📺
          </p>
        )}
      </div>
    </MainLayout>
  );
};

export default TVShowsPage;
