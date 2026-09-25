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
      <div className="relative w-full h-[75vh] sm:h-[80vh] min-h-[460px] max-h-[780px] overflow-hidden bg-cv-dark">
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
        <AnimatePresence mode="wait">
          <motion.div
            key={`content-${currentIndex}`}
            className="cv-container absolute bottom-12 sm:bottom-16 md:bottom-20 left-0 right-0 max-w-[780px] z-10"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            {/* Meta */}
            <div className="flex items-center gap-2.5 sm:gap-3.5 mb-3 sm:mb-4 flex-wrap">
              <span className="flex items-center gap-1 bg-cv-gold/10 border border-cv-gold/30 text-cv-gold font-bold px-2 py-0.5 rounded text-xs sm:text-sm shadow-sm">
                <FiStar size={13} fill="currentColor" className="mb-0.5" />
                {current.vote_average?.toFixed(1)}
              </span>
              {year && <span className="text-white/80 text-xs sm:text-sm font-semibold tracking-wide">{year}</span>}
              {current.runtime && (
                <span className="flex items-center gap-1.5 text-white/80 text-xs sm:text-sm font-semibold tracking-wide">
                  <FiClock size={12} className="text-white/60" />
                  {formatRuntime(current.runtime)}
                </span>
              )}
              {genres?.map((g) => (
                <span key={g} className="chip bg-white/5 border-white/10 text-white/90 text-[10px] sm:text-[11px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider">{g}</span>
              ))}
            </div>

            {/* Title */}
            <h1 className="font-inter font-black text-3xl sm:text-5xl md:text-6xl lg:text-7xl text-white text-shadow mb-3 sm:mb-4 tracking-tight leading-tight">
              {title}
            </h1>

            {/* Overview */}
            <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-6 sm:mb-8 line-clamp-2 sm:line-clamp-3 max-w-[580px] text-shadow">
              {current.overview}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-3 sm:gap-4">
              <motion.button
                onClick={handlePlay}
                disabled={trailerLoading}
                className="btn-primary text-base sm:text-lg !px-8 !py-3 sm:!px-10 sm:!py-3.5 shadow-[0_4px_20px_rgba(229,9,20,0.4)] flex items-center gap-2.5"
                whileHover={{ scale: 1.05, translateY: -2, boxShadow: '0 8px 25px rgba(229, 9, 20, 0.5)' }}
                whileTap={{ scale: 0.98, translateY: 0 }}
                id="hero-play-btn"
              >
                {trailerLoading
                  ? <FiLoader size={20} className="animate-spin" />
                  : <FiPlay size={20} fill="currentColor" />
                }
                {trailerLoading ? 'Loading…' : 'Play Now'}
              </motion.button>
              <motion.button
                onClick={handleInfo}
                className="btn-secondary text-base sm:text-lg !px-8 !py-3 sm:!px-10 sm:!py-3.5 shadow-[0_4px_20px_rgba(0,0,0,0.3)] bg-white/10 backdrop-blur-md border border-white/15 flex items-center gap-2.5"
                whileHover={{ scale: 1.05, translateY: -2, backgroundColor: 'rgba(255, 255, 255, 0.22)', boxShadow: '0 8px 25px rgba(255, 255, 255, 0.1)' }}
                whileTap={{ scale: 0.98, translateY: 0 }}
              >
                <FiInfo size={20} />
                More Info
              </motion.button>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dots navigation */}
        {featured.length > 1 && (
          <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-2 z-10">
            {featured.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={`transition-all duration-300 rounded-full ${
                  i === currentIndex ? 'w-8 h-2 bg-cv-red' : 'w-2 h-2 bg-white/40'
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        )}

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-cv-dark to-transparent z-0" />
      </div>

      {/* Trailer Modal */}
      <TrailerModal isOpen={trailerOpen} trailerKey={trailerKey} onClose={closeTrailer} />
    </>
  );
};

export default HeroBanner;
