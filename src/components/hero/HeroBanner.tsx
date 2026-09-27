import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlay, FiInfo, FiStar, FiClock, FiLoader } from 'react-icons/fi';
import { getBackdropUrl } from '../../services/tmdb';
import { formatRuntime, formatYear, MOVIE_GENRES } from '../../utils';
import type { Movie } from '../../types';
import useTrailer from '../../hooks/useTrailer';
import TrailerModal from '../common/TrailerModal';

interface HeroBannerProps {
  movies: Movie[];
  mediaType?: 'movie' | 'tv';
}

const HeroBanner: React.FC<HeroBannerProps> = ({ movies, mediaType = 'movie' }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const navigate = useNavigate();
  const { trailerKey, trailerOpen, loading: trailerLoading, openTrailer, closeTrailer } = useTrailer();

  const featured = movies.slice(0, 5);
  const current = featured[currentIndex];

  // Auto-rotate every 8 seconds
  useEffect(() => {
    if (featured.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((i) => (i + 1) % featured.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [featured.length]);

  useEffect(() => {
    setImgLoaded(false);
  }, [currentIndex]);

  if (!current) return null;

  const type = mediaType;
  const title = current.title || current.name || '';
  const year = formatYear(current.release_date || current.first_air_date);
  const genres = current.genre_ids?.slice(0, 3).map(id => MOVIE_GENRES[id]).filter(Boolean);
  const handlePlay = () => openTrailer(current.id, type, current);
  const handleInfo = () => navigate(`/${type}/${current.id}`);

  return (
    <>
      <div className="relative w-full h-[70vh] sm:h-[74vh] md:h-[76vh] min-h-[520px] max-h-[700px] overflow-hidden bg-cv-dark">
        {/* Backdrop Image */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            className="absolute inset-0 select-none pointer-events-none"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: imgLoaded ? 1 : 0, scale: 1.02 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1 },
              scale: { duration: 8, ease: 'easeOut' }
            }}
          >
            <img
              src={getBackdropUrl(current.backdrop_path, 'original')}
              alt={title}
              className="w-full h-full object-cover"
              onLoad={() => setImgLoaded(true)}
            />
            {/* Gradient overlays */}
            <div className="hero-overlay absolute inset-0" />
          </motion.div>
        </AnimatePresence>

        {/* Loading state */}
        {!imgLoaded && (
          <div className="absolute inset-0 bg-cv-surface animate-pulse" />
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
                <div className="flex items-center gap-3 sm:gap-3.5 mb-3 sm:mb-4 flex-wrap">
                  <span className="h-[34px] px-3.5 rounded-full inline-flex items-center gap-1.5 bg-cv-gold/15 border border-cv-gold/35 text-cv-gold font-bold text-xs sm:text-sm shadow-sm select-none">
                    <FiStar size={13} fill="currentColor" className="mb-0.5" />
                    {current.vote_average?.toFixed(1)}
                  </span>
                  {year && (
                    <span className="h-[34px] px-3.5 rounded-full inline-flex items-center bg-white/10 border border-white/15 text-white/90 font-semibold text-xs sm:text-sm backdrop-blur-sm select-none">
                      {year}
                    </span>
                  )}
                  {current.runtime && (
                    <span className="h-[34px] px-3.5 rounded-full inline-flex items-center gap-1.5 bg-white/10 border border-white/15 text-white/80 font-medium text-xs sm:text-sm backdrop-blur-sm select-none">
                      <FiClock size={12} className="text-white/60" />
                      {formatRuntime(current.runtime)}
                    </span>
                  )}
                  {genres?.map((g) => (
                    <span
                      key={g}
                      className="h-[34px] px-3.5 rounded-full inline-flex items-center bg-white/10 border border-white/15 text-white/90 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-sm select-none"
                    >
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
                    disabled={trailerLoading}
                    className="hero-btn-primary"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
                    id="hero-play-btn"
                  >
                    {trailerLoading ? (
                      <FiLoader size={20} className="animate-spin" />
                    ) : (
                      <FiPlay size={20} fill="currentColor" />
                    )}
                    <span>{trailerLoading ? 'Loading…' : 'Play Now'}</span>
                  </motion.button>
                  <motion.button
                    onClick={handleInfo}
                    className="hero-btn-secondary"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.98 }}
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

      {/* Trailer Modal */}
      <TrailerModal isOpen={trailerOpen} trailerKey={trailerKey} onClose={closeTrailer} />
    </>
  );
};

export default HeroBanner;
