import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlay, FiPlus, FiCheck, FiThumbsUp, FiChevronDown, FiStar, FiLoader } from 'react-icons/fi';
import { getPosterUrl, getPosterPlaceholderUrl, getBackdropUrl, getMovieDetails, getTVDetails } from '../../services/tmdb';
import { useFavorites } from '../../contexts/FavoritesContext';
import { formatYear, formatRuntime, MOVIE_GENRES, TV_GENRES } from '../../utils';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import type { Movie, Genre } from '../../types';
import useTrailer from '../../hooks/useTrailer';
import TrailerModal from '../common/TrailerModal';

interface CachedMeta {
  runtime?: number;
  number_of_seasons?: number;
  genres?: Genre[];
}

const detailsCache = new Map<string, CachedMeta>();
const inFlightRequests = new Map<string, Promise<CachedMeta | null>>();

const LIKED_STORAGE_KEY = 'cinevault_liked_titles';

const readLikedSet = (): Set<string> => {
  try {
    const raw = localStorage.getItem(LIKED_STORAGE_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
};

const writeLikedSet = (set: Set<string>) => {
  try {
    localStorage.setItem(LIKED_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage quota errors
  }
};

interface HoverRect {
  top: number;
  left: number;
  width: number;
}

interface MovieCardProps {
  movie: Movie;
  mediaType?: 'movie' | 'tv';
}

const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  mediaType = 'movie',
}) => {
  const [hovered, setHovered] = useState(false);
  const [hoverRect, setHoverRect] = useState<HoverRect | null>(null);
  const [imgError, setImgError] = useState(false);
  const [backdropError, setBackdropError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [extraMeta, setExtraMeta] = useState<CachedMeta | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const hoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigate = useNavigate();
  const network = useNetworkStatus();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { trailerKey, trailerOpen, loading: trailerLoading, openTrailer, closeTrailer } = useTrailer();

  const type = (movie.media_type as 'movie' | 'tv') || mediaType;
  const cacheKey = `${type}:${movie.id}`;
  const [liked, setLiked] = useState<boolean>(() => readLikedSet().has(cacheKey));

  const title = movie.title || movie.name || 'Unknown';
  const year = formatYear(movie.release_date || movie.first_air_date);
  const rating = movie.vote_average ? movie.vote_average.toFixed(1) : null;
  const posterSrc = imgError
    ? 'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image'
    : getPosterUrl(movie.poster_path, network.posterSize);
  const posterPlaceholderSrc = !imgError ? getPosterPlaceholderUrl(movie.poster_path) : null;
  const backdropSrc =
    !backdropError && movie.backdrop_path
      ? getBackdropUrl(movie.backdrop_path, network.backdropSize)
      : posterSrc;
  const isInList = isFavorite(movie.id, type);

  const genreMap = type === 'tv' ? TV_GENRES : MOVIE_GENRES;
  const resolvedGenres: string[] = (() => {
    const genreList = extraMeta?.genres || movie.genres;
    if (genreList && genreList.length > 0) {
      return genreList.slice(0, 3).map((g) => g.name);
    }
    if (movie.genre_ids && movie.genre_ids.length > 0) {
      return movie.genre_ids
        .map((id) => genreMap[id] || MOVIE_GENRES[id] || TV_GENRES[id])
        .filter(Boolean)
        .slice(0, 3);
    }
    return [];
  })();

  const runtimeMinutes = extraMeta?.runtime ?? movie.runtime;
  const seasonCount = extraMeta?.number_of_seasons ?? movie.number_of_seasons;
  const durationLabel =
    type === 'tv'
      ? seasonCount
        ? `${seasonCount} ${seasonCount === 1 ? 'Season' : 'Seasons'}`
        : null
      : runtimeMinutes
        ? formatRuntime(runtimeMinutes)
        : null;

  const clearHoverTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const loadHoverDetails = useCallback(() => {
    if (network.saveData || movie.runtime || movie.number_of_seasons) return;
    const cached = detailsCache.get(cacheKey);
    if (cached) {
      setExtraMeta(cached);
      return;
    }

    let req = inFlightRequests.get(cacheKey);
    if (!req) {
      req = (type === 'tv' ? getTVDetails(movie.id) : getMovieDetails(movie.id))
        .then((data) => {
          const meta: CachedMeta = {
            runtime: data.runtime,
            number_of_seasons: data.number_of_seasons,
            genres: data.genres,
          };
          detailsCache.set(cacheKey, meta);
          return meta;
        })
        .catch(() => null)
        .finally(() => {
          inFlightRequests.delete(cacheKey);
        });
      inFlightRequests.set(cacheKey, req);
    }

    req.then((meta) => {
      if (meta) setExtraMeta(meta);
    });
  }, [cacheKey, movie.id, movie.number_of_seasons, movie.runtime, network.saveData, type]);

  const openExpandedPreview = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const expandedWidth = Math.min(340, Math.max(296, Math.round(rect.width * 1.48)));
    const estimatedHeight = Math.round((expandedWidth * 9) / 16) + 148;
    const margin = 16;

    let left = rect.left + rect.width / 2 - expandedWidth / 2;
    left = Math.max(margin, Math.min(left, viewportWidth - expandedWidth - margin));

    let top = rect.top - 22;
    if (top + estimatedHeight > viewportHeight - margin) {
      top = Math.max(margin, viewportHeight - estimatedHeight - margin);
    }
    top = Math.max(76, top);

    setHoverRect({
      top: top + window.scrollY,
      left: left + window.scrollX,
      width: expandedWidth,
    });
    setHovered(true);
    loadHoverDetails();
  }, [loadHoverDetails]);

  const handleMouseEnter = () => {
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    clearHoverTimer();
    hoverTimerRef.current = setTimeout(openExpandedPreview, 260);
  };

  const handleMouseLeaveBase = () => {
    clearHoverTimer();
  };

  const handleMouseLeaveExpanded = () => {
    clearHoverTimer();
    setHovered(false);
  };

  useEffect(() => {
    if (!hovered) return;
    const handleScroll = () => {
      setHovered(false);
    };
    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll, { capture: true });
      window.removeEventListener('resize', handleScroll);
    };
  }, [hovered]);

  useEffect(() => () => clearHoverTimer(), [clearHoverTimer]);

  const handleClick = () => navigate(`/${type}/${movie.id}`);

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await toggleFavorite({
      movieId: movie.id,
      mediaType: type,
      title,
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      vote_average: movie.vote_average,
      release_date: movie.release_date || movie.first_air_date,
    });
  };

  const handleToggleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextSet = readLikedSet();
    if (nextSet.has(cacheKey)) {
      nextSet.delete(cacheKey);
      setLiked(false);
    } else {
      nextSet.add(cacheKey);
      setLiked(true);
    }
    writeLikedSet(nextSet);
  };

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    openTrailer(movie.id, type, movie);
  };

  const handleInfo = (e: React.MouseEvent) => {
    e.stopPropagation();
    setHovered(false);
    navigate(`/${type}/${movie.id}`);
  };

  return (
    <>
      <div
        ref={cardRef}
        className="movie-card flex-shrink-0 cursor-pointer group relative select-none w-full"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeaveBase}
        onClick={handleClick}
      >
        {/* Poster Image Container — Standard 2:3 ratio, rounded-2xl, smooth red-border hover */}
        <div
          className="relative w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-cv-card border border-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.5)] group-hover:border-cv-red/45 transition-all duration-300"
          style={{ aspectRatio: '2/3' }}
        >
          {/* Loading Skeleton & Low-Res Placeholder */}
          {imageLoading && (
            <>
              <div className="absolute inset-0 skeleton rounded-[12px] sm:rounded-[16px] z-10" />
              {posterPlaceholderSrc && (
                <img
                  src={posterPlaceholderSrc}
                  alt=""
                  aria-hidden="true"
                  width={300}
                  height={450}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover blur-md scale-105 opacity-70 z-10"
                />
              )}
            </>
          )}

          {/* Poster Image */}
          <img
            src={posterSrc}
            alt={title}
            width={300}
            height={450}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover transition-opacity duration-300 ${
              imageLoading ? 'opacity-0' : 'opacity-100'
            }`}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImgError(true);
              setImageLoading(false);
            }}
          />

          {/* Compact Rating Badge */}
          {!imageLoading && rating && (
            <div className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 h-[20px] sm:h-[24px] px-1.5 sm:px-2 flex items-center gap-0.5 sm:gap-1 bg-[#08080C]/80 backdrop-blur-md rounded-md sm:rounded-lg border border-white/10 shadow-sm z-10">
              <FiStar size={10} className="text-cv-gold fill-current sm:w-[11px] sm:h-[11px]" />
              <span className="text-[10px] sm:text-[12px] font-bold text-cv-gold leading-none">{rating}</span>
            </div>
          )}

          {/* Media Type Tag */}
          {!imageLoading && (
            <div className="absolute top-1.5 right-1.5 sm:top-3 sm:right-3 z-10">
              <span
                className={`text-[8px] sm:text-[9.5px] uppercase tracking-wider font-extrabold px-1 sm:px-1.5 py-0.5 rounded sm:rounded-md border backdrop-blur-md ${
                  type === 'tv'
                    ? 'bg-blue-950/70 text-blue-300 border-blue-500/25'
                    : 'bg-red-950/70 text-red-300 border-red-500/25'
                }`}
              >
                {type === 'tv' ? 'TV' : 'Film'}
              </span>
            </div>
          )}
        </div>

        {/* Info below card */}
        <div className="mt-1.5 sm:mt-2.5 px-0.5">
          <p className="text-[12px] sm:text-[15px] font-bold text-white/90 group-hover:text-white transition-colors truncate leading-snug">
            {title}
          </p>
          <div className="flex items-center gap-1 sm:gap-1.5 mt-0.5 sm:mt-1.5">
            {year && <span className="text-[10.5px] sm:text-[13px] text-white/45 font-medium">{year}</span>}
            <span className="text-[9px] sm:text-[10px] text-white/30">•</span>
            <span
              className={`text-[8.5px] sm:text-[10.5px] uppercase font-bold tracking-wider px-1 sm:px-1.5 py-0.5 rounded ${
                type === 'tv' ? 'bg-blue-500/15 text-blue-400' : 'bg-cv-red/15 text-cv-red'
              }`}
            >
              {type === 'tv' ? 'TV' : 'Movie'}
            </span>
          </div>
        </div>
      </div>

      {/* Netflix-style Expanded Hover Preview (Portaled to prevent row clipping & layout shift) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {hovered && hoverRect && (
              <motion.div
                key={`preview-${cacheKey}`}
                style={{
                  position: 'absolute',
                  top: hoverRect.top,
                  left: hoverRect.left,
                  width: hoverRect.width,
                  zIndex: 80,
                }}
                initial={{ opacity: 0, scale: 0.86, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 8 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onMouseLeave={handleMouseLeaveExpanded}
                onClick={handleClick}
                className="rounded-2xl overflow-hidden bg-[#14141C] border border-white/15 shadow-[0_22px_55px_rgba(0,0,0,0.92),0_0_28px_rgba(229,9,20,0.22)] cursor-pointer select-none"
              >
                {/* Landscape 16:9 Backdrop */}
                <div className="relative w-full aspect-video bg-cv-card overflow-hidden">
                  <img
                    src={backdropSrc}
                    alt={title}
                    width={780}
                    height={439}
                    loading="lazy"
                    onError={() => setBackdropError(true)}
                    className="w-full h-full object-cover"
                    decoding="async"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, #14141C 0%, rgba(20,20,28,0.45) 45%, rgba(0,0,0,0.12) 100%)',
                    }}
                  />

                  {/* Top-right Type Pill */}
                  <div className="absolute top-2.5 right-2.5">
                    <span
                      className={`text-[9.5px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-md border backdrop-blur-md ${
                        type === 'tv'
                          ? 'bg-blue-950/80 text-blue-300 border-blue-400/30'
                          : 'bg-cv-red/85 text-white border-red-400/35'
                      }`}
                    >
                      {type === 'tv' ? 'Series' : 'Movie'}
                    </span>
                  </div>

                  {/* Title Overlaid on Bottom of Backdrop */}
                  <div className="absolute bottom-2.5 left-3.5 right-3.5">
                    <h3 className="text-[15px] font-extrabold text-white leading-tight line-clamp-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                      {title}
                    </h3>
                  </div>
                </div>

                {/* Expanded Preview Controls & Metadata */}
                <div className="p-3.5 pt-2.5 flex flex-col gap-2.5">
                  {/* Action Buttons: Play, Add to List, Like, More Details */}
                  <div className="flex items-center gap-2">
                    <motion.button
                      onClick={handlePlay}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.92 }}
                      disabled={trailerLoading}
                      aria-label={`Play trailer for ${title}`}
                      title="Play Trailer"
                      className="w-9 h-9 rounded-full bg-white text-black hover:bg-cv-red hover:text-white flex items-center justify-center shadow-md hover:shadow-[0_0_16px_rgba(229,9,20,0.6)] transition-colors cursor-pointer"
                    >
                      {trailerLoading ? (
                        <FiLoader size={14} className="animate-spin text-cv-red" />
                      ) : (
                        <FiPlay size={15} className="ml-0.5" fill="currentColor" />
                      )}
                    </motion.button>

                    <motion.button
                      onClick={handleToggleFavorite}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.92 }}
                      aria-label={isInList ? 'Remove from list' : 'Add to list'}
                      title={isInList ? 'Remove from My List' : 'Add to My List'}
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                        isInList
                          ? 'bg-cv-red border-cv-red text-white shadow-[0_0_12px_rgba(229,9,20,0.45)]'
                          : 'bg-white/10 border-white/25 text-white hover:border-white/60 hover:bg-white/20'
                      }`}
                    >
                      {isInList ? <FiCheck size={15} /> : <FiPlus size={15} />}
                    </motion.button>

                    <motion.button
                      onClick={handleToggleLike}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.92 }}
                      aria-label={liked ? 'Unlike' : 'Like'}
                      title={liked ? 'Liked' : 'I like this'}
                      className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                        liked
                          ? 'bg-cv-red/20 border-cv-red text-cv-red shadow-[0_0_12px_rgba(229,9,20,0.35)]'
                          : 'bg-white/10 border-white/25 text-white hover:border-white/60 hover:bg-white/20'
                      }`}
                    >
                      <FiThumbsUp size={14} />
                    </motion.button>

                    <motion.button
                      onClick={handleInfo}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.92 }}
                      aria-label={`More details for ${title}`}
                      title="More Details"
                      className="ml-auto w-9 h-9 rounded-full bg-white/10 border border-white/25 text-white hover:border-white/60 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <FiChevronDown size={17} />
                    </motion.button>
                  </div>

                  {/* Metadata Row: Rating, Duration, Year, HD Badge */}
                  <div className="flex items-center flex-wrap gap-2 text-[12px] font-semibold">
                    {rating && (
                      <span className="inline-flex items-center gap-1 text-cv-gold font-bold">
                        <FiStar size={11} className="fill-current" />
                        {rating}
                      </span>
                    )}
                    {durationLabel && <span className="text-white/80">{durationLabel}</span>}
                    {year && <span className="text-white/50">{year}</span>}
                    <span className="px-1.5 py-0.2 rounded border border-white/35 text-[10px] font-extrabold tracking-wider text-white/90 leading-4">
                      HD
                    </span>
                  </div>

                  {/* Genres */}
                  {resolvedGenres.length > 0 && (
                    <div className="flex items-center flex-wrap gap-1.5 text-[11.5px] text-white/75 font-medium">
                      {resolvedGenres.map((genre, idx) => (
                        <React.Fragment key={genre}>
                          {idx > 0 && <span className="text-white/30">•</span>}
                          <span>{genre}</span>
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Trailer Modal */}
      <TrailerModal isOpen={trailerOpen} trailerKey={trailerKey} onClose={closeTrailer} />
    </>
  );
};

export default MovieCard;
