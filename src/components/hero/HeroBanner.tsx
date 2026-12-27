import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlay, FiInfo, FiStar, FiClock } from 'react-icons/fi';
import { getBackdropUrl, getBackdropPlaceholderUrl } from '../../services/tmdb';
import { formatRuntime, formatYear, MOVIE_GENRES } from '../../utils';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import type { Movie } from '../../types';

interface HeroBannerProps {
  movies: Movie[];
  mediaType?: 'movie' | 'tv';
}

const HeroBanner: React.FC<HeroBannerProps> = ({ movies, mediaType = 'movie' }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const navigate = useNavigate();
  const { isSlowConnection, backdropSize } = useNetworkStatus();

  const featured = movies.slice(0, 5);
  const current = featured[currentIndex];

  // Auto-rotate every 8 seconds (paused on slow connections to save bandwidth)
  useEffect(() => {
    if (featured.length <= 1 || isSlowConnection) return;
    const timer = setInterval(() => {
      setCurrentIndex((i) => (i + 1) % featured.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [featured.length, isSlowConnection]);

  useEffect(() => {
    setImgLoaded(false);
  }, [currentIndex]);

  if (!current) return null;

  const type = current.media_type || mediaType || 'movie';
  const title = current.title || current.name || '';
  const year = formatYear(current.release_date || current.first_air_date);
  const genres = current.genre_ids?.slice(0, 3).map((id) => MOVIE_GENRES[id]).filter(Boolean);

  // Directly triggers working trailer playback via the shared WatchPage player
  const handlePlay = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!current?.id) return;
    const targetType = current.media_type || mediaType || 'movie';
    navigate(`/watch/${targetType}/${current.id}`, { state: { movie: current } });
  };

  const handleInfo = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!current?.id) return;
    const targetType = current.media_type || mediaType || 'movie';
    navigate(`/${targetType}/${current.id}`);
  };

  return (
    <>
      <div className="relative w-full h-[70vh] sm:h-[74vh] md:h-[76vh] min-h-[520px] max-h-[700px] overflow-hidden bg-cv-dark">
        {/* Backdrop Image */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            className="absolute inset-0 select-none pointer-events-none"
            initial={{ opacity: 0, scale: isSlowConnection ? 1 : 1.08 }}
            animate={{ opacity: imgLoaded ? 1 : 0, scale: isSlowConnection ? 1 : 1.02 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: isSlowConnection ? 0.25 : 1 },
              scale: { duration: isSlowConnection ? 0 : 8, ease: 'easeOut' },
            }}
          >
            <img
              src={getBackdropUrl(current.backdrop_path, backdropSize)}
              alt={title}
              width={1280}
              height={720}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover"
              onLoad={() => setImgLoaded(true)}
            />
            {/* Gradient overlays */}
            <div className="hero-overlay absolute inset-0" />
          </motion.div>
        </AnimatePresence>

        {/* Low-res Placeholder + Shimmer while full backdrop loads */}
        {!imgLoaded && (
          <div className="absolute inset-0 bg-cv-surface">
            {getBackdropPlaceholderUrl(current.backdrop_path) && (
              <img
                src={getBackdropPlaceholderUrl(current.backdrop_path) || ''}
                alt=""
                aria-hidden="true"
                width={1280}
                height={720}
                loading="eager"
                className="w-full h-full object-cover blur-lg scale-105 opacity-60"
              />
            )}
            <div className="hero-overlay absolute inset-0 animate-pulse" />
          </div>
        )}

        {/* Content */}
        <div className="hero-content-wrapper">
          <div className="cv-container pointer-events-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={`content-${currentIndex}`}
                className="max-w-[700px]"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              >
                {/* Meta Badges */}
                <div className="hero-badges-row">
                  <span className="hero-badge-rating">
                    <FiStar size={14} fill="currentColor" className="text-cv-gold flex-shrink-0" />
                    <span>{current.vote_average?.toFixed(1)}</span>
                  </span>
                  {year && (
                    <span className="hero-badge-year">
                      {year}
                    </span>
                  )}
                  {current.runtime && (
                    <span className="hero-badge-runtime">
                      <FiClock size={13} className="text-white/60 flex-shrink-0" />
                      <span>{formatRuntime(current.runtime)}</span>
                    </span>
                  )}
                  {genres?.map((g) => (
                    <span key={g} className="hero-badge-genre">
                      {g}
                    </span>
                  ))}
                </div>

                {/* Title */}
                <h1 className="hero-title">
                  {title}
                </h1>

                {/* Overview */}
                <p className="hero-description">
                  {current.overview}
                </p>

                {/* CTA Buttons */}
                <div className="hero-cta-group">
                  <motion.button
                    onClick={handlePlay}
                    className="hero-btn-primary cursor-pointer"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    id="hero-play-btn"
                    aria-label={`Play trailer for ${title}`}
                  >
                    <FiPlay size={20} fill="currentColor" />
                    <span>Play Now</span>
                  </motion.button>
                  <motion.button
                    onClick={handleInfo}
                    className="hero-btn-secondary cursor-pointer"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    id="hero-info-btn"
                    aria-label={`More info for ${title}`}
                  >
                    <FiInfo size={20} />
                    <span>More Info</span>
                  </motion.button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Dots navigation */}
        {featured.length > 1 && (
          <div className="hero-dots-container">
            {featured.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  i === currentIndex
                    ? 'w-[38px] h-2 bg-cv-red shadow-[0_0_8px_rgba(229,9,20,0.6)]'
                    : 'w-2 h-2 bg-white/35 hover:bg-white/60'
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        )}

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-28 bg-gradient-to-t from-cv-dark to-transparent z-0 pointer-events-none" />
      </div>
    </>
  );
};

export default HeroBanner;
