import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlay, FiPlus, FiCheck, FiThumbsUp, FiInfo, FiStar, FiLoader } from 'react-icons/fi';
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
  height: number;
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
      return genreList.slice(0, 4).map((g) => g.name);
    }
    if (movie.genre_ids && movie.genre_ids.length > 0) {
      return movie.genre_ids
        .map((id) => genreMap[id] || MOVIE_GENRES[id] || TV_GENRES[id])
        .filter(Boolean)
        .slice(0, 4);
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
    if (trailerOpen || document.body.dataset.trailerOpen === 'true') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = window.innerHeight;
    const margin = 16;
    const topSafe = 76;

    // Match reference: tall vertical portrait expansion extending above & below neighbors
    // while giving labeled action buttons ("Play", "+ My List", Like, Info) clean breathing room
    const width = Math.min(340, Math.max(296, Math.round(rect.width * 1.4)));
    const desiredHeight = Math.round(width * 1.42);
    const maxHeight = Math.max(rect.height, viewportHeight - topSafe - margin);
    const height = Math.min(desiredHeight, maxHeight);

    let left = rect.left + rect.width / 2 - width / 2;
    left = Math.max(margin, Math.min(left, viewportWidth - width - margin));

    let top = rect.top + rect.height / 2 - height / 2;
    if (top + height > viewportHeight - margin) {
      top = viewportHeight - height - margin;
    }
    if (top < topSafe) {
      top = topSafe;
    }

    setHoverRect({
      top: top + window.scrollY,
      left: left + window.scrollX,
      width,
      height,
    });
    setHovered(true);
    loadHoverDetails();
  }, [loadHoverDetails, trailerOpen]);

  const matchPercent = movie.vote_average
    ? Math.min(99, Math.max(55, Math.round(movie.vote_average * 10)))
    : null;
  const ageRating = movie.adult ? 'U/A 18+' : type === 'tv' ? 'U/A 16+' : 'U/A 13+';
  const statusBadge = (() => {
    const releaseStr = movie.release_date || movie.first_air_date;
    if (releaseStr) {
      const daysSince = (Date.now() - new Date(releaseStr).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSince >= -30 && daysSince <= 180) return 'Recently Added';
    }
    if (movie.vote_average && movie.vote_average >= 7.8) return 'Top Rated';
    return type === 'tv' ? 'Series' : 'Trending';
  })();

  const handleMouseEnter = () => {
    if (typeof window === 'undefined') return;
    if (trailerOpen || document.body.dataset.trailerOpen === 'true') return;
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
    clearHoverTimer();
    setHovered(false);
    setHoverRect(null);
    openTrailer(movie.id, type, movie);
  };

  const handleInfo = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearHoverTimer();
    setHovered(false);
    setHoverRect(null);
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
            <div
              className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 h-[22px] sm:h-[24px] flex items-center gap-1 bg-[#08080C]/85 backdrop-blur-md rounded-md sm:rounded-lg border border-white/15 shadow-sm z-10"
              style={{ padding: '0 7px' }}
            >
              <FiStar size={10} className="text-cv-gold fill-current sm:w-[11px] sm:h-[11px]" />
              <span className="text-[10px] sm:text-[11.5px] font-bold text-cv-gold leading-none">{rating}</span>
            </div>
          )}

          {/* Media Type Tag */}
          {!imageLoading && (
            <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10">
              <span
                className={`inline-flex items-center justify-center text-[8px] sm:text-[9.5px] uppercase tracking-wider font-extrabold rounded sm:rounded-md border backdrop-blur-md leading-none ${
                  type === 'tv'
                    ? 'bg-blue-950/80 text-blue-300 border-blue-500/30'
                    : 'bg-red-950/80 text-red-300 border-red-500/30'
                }`}
                style={{ padding: '4px 6px' }}
              >
                {type === 'tv' ? 'TV' : 'Film'}
              </span>
            </div>
          )}
        </div>

        {/* Info below card */}
        <div className="mt-1.5 sm:mt-2.5" style={{ marginTop: 8, padding: '0 2px' }}>
          <p className="text-[12px] sm:text-[14.5px] font-bold text-white/90 group-hover:text-white transition-colors truncate leading-snug">
            {title}
          </p>
          <div className="flex items-center gap-1.5" style={{ marginTop: 4 }}>
            {year && <span className="text-[10.5px] sm:text-[12.5px] text-white/45 font-medium">{year}</span>}
            <span className="text-[9px] sm:text-[10px] text-white/30">•</span>
            <span
              className={`text-[8.5px] sm:text-[10px] uppercase font-bold tracking-wider rounded leading-none ${
                type === 'tv' ? 'bg-blue-500/15 text-blue-400' : 'bg-cv-red/15 text-cv-red'
              }`}
              style={{ padding: '2px 5px' }}
            >
              {type === 'tv' ? 'TV' : 'Movie'}
            </span>
          </div>
        </div>
      </div>

      {/* Expanded Netflix-style Hover Preview (full-bleed poster, glowing red border, portaled to avoid clipping) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {hovered && !trailerOpen && hoverRect && (
              <motion.div
                key={`preview-${cacheKey}`}
                className="cv-card-preview"
                style={{
                  top: hoverRect.top,
                  left: hoverRect.left,
                  width: hoverRect.width,
                  height: hoverRect.height,
                }}
                initial={{ opacity: 0, scale: 0.78 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.84 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                onMouseLeave={handleMouseLeaveExpanded}
                onClick={handleClick}
              >
                {/* Full-bleed Poster Image */}
                <img
                  src={posterSrc || backdropSrc}
                  alt={title}
                  width={340}
                  height={483}
                  loading="eager"
                  onError={() => setBackdropError(true)}
                  className="cv-card-preview-poster"
                  decoding="async"
                />

                {/* Smooth Cinematic Bottom Gradient */}
                <div className="cv-card-preview-gradient" />

                {/* Top-left Red Status Pill */}
                <span className="cv-card-preview-badge">{statusBadge}</span>

                {/* Overlaid Title, Action Buttons, Metadata & Genres */}
                <div className="cv-card-preview-content">
                  <h3 className="cv-card-preview-title">{title}</h3>

                  {/* Action Buttons Row: Play | + My List | Like | Info */}
                  <div className="cv-card-preview-actions">
                    <button
                      onClick={handlePlay}
                      disabled={trailerLoading}
                      aria-label={`Play trailer for ${title}`}
                      title="Play Trailer"
                      className="cv-card-preview-play"
                    >
                      {trailerLoading ? (
                        <FiLoader size={14} className="animate-spin text-cv-red" />
                      ) : (
                        <FiPlay size={14} fill="currentColor" />
                      )}
                      <span>Play</span>
                    </button>

                    <button
                      onClick={handleToggleFavorite}
                      aria-label={isInList ? 'Remove from list' : 'Add to list'}
                      title={isInList ? 'Remove from My List' : 'Add to My List'}
                      className={`cv-card-preview-list ${
                        isInList ? 'cv-card-preview-list--active' : ''
                      }`}
                    >
                      {isInList ? <FiCheck size={14} /> : <FiPlus size={14} />}
                      <span>{isInList ? 'In List' : 'My List'}</span>
                    </button>

                    <button
                      onClick={handleToggleLike}
                      aria-label={liked ? 'Unlike' : 'Like'}
                      title={liked ? 'Liked' : 'I like this'}
                      className={`cv-card-preview-icon-btn ${
                        liked ? 'cv-card-preview-icon-btn--liked' : ''
                      }`}
                    >
                      <FiThumbsUp size={15} />
                    </button>

                    <button
                      onClick={handleInfo}
                      aria-label={`More details for ${title}`}
                      title="More Details"
                      className="cv-card-preview-icon-btn"
                    >
                      <FiInfo size={16} />
                    </button>
                  </div>

                  {/* Metadata Row: Match % | Age Rating | Duration | HD */}
                  <div className="cv-card-preview-meta">
                    {matchPercent !== null && (
                      <>
                        <span className="cv-card-preview-match">{matchPercent}% Match</span>
                        <span className="cv-card-preview-divider" />
                      </>
                    )}
                    <span>{ageRating}</span>
                    {durationLabel && (
                      <>
                        <span className="cv-card-preview-divider" />
                        <span>{durationLabel}</span>
                      </>
                    )}
                    <span className="cv-card-preview-hd">HD</span>
                  </div>

                  {/* Genres Row */}
                  {resolvedGenres.length > 0 && (
                    <div className="cv-card-preview-genres">
                      {resolvedGenres.map((genre, idx) => (
                        <React.Fragment key={genre}>
                          {idx > 0 && <span className="text-white/40">•</span>}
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
