import React, { useRef, useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import MovieCard from '../cards/MovieCard';
import { MovieCardSkeleton } from '../common/Skeleton';
import type { Movie } from '../../types';

interface MovieRowProps {
  title: string;
  movies: Movie[];
  loading?: boolean;
  mediaType?: 'movie' | 'tv';
}

const MovieRow: React.FC<MovieRowProps> = ({
  title,
  movies,
  loading = false,
  mediaType = 'movie',
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setShowLeft(scrollLeft > 8);
    setShowRight(scrollLeft < scrollWidth - clientWidth - 8);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    // Initial check after content renders
    const timer = setTimeout(checkScroll, 100);
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, movies]);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.querySelector('.movie-card-wrapper')?.clientWidth ?? 250;
    const gap = 16;
    // Scroll by ~4 cards at a time
    const scrollAmount = (cardWidth + gap) * 4;
    el.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
  };

  return (
    <motion.section
      className="mb-10 md:mb-12"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45 }}
    >
      {/* Section Title */}
      <div className="cv-container mb-3 md:mb-4">
        <h2 className="font-inter font-bold text-xl md:text-2xl text-white tracking-tight">
          {title}
        </h2>
      </div>

      {/* Scrollable Carousel Container */}
      <div
        className="relative"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Left Fade Gradient */}
        <div
          className="absolute left-0 top-0 bottom-6 w-16 md:w-20 pointer-events-none z-10 transition-opacity duration-300"
          style={{
            background: 'linear-gradient(to right, #0A0A0F 0%, transparent 100%)',
            opacity: showLeft ? 1 : 0,
          }}
        />
        {/* Right Fade Gradient */}
        <div
          className="absolute right-0 top-0 bottom-6 w-16 md:w-20 pointer-events-none z-10 transition-opacity duration-300"
          style={{
            background: 'linear-gradient(to left, #0A0A0F 0%, transparent 100%)',
            opacity: showRight ? 1 : 0,
          }}
        />

        {/* Left Arrow */}
        <AnimatePresence>
          {isHovered && showLeft && (
            <motion.button
              key="left-arrow"
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -4 }}
              transition={{ duration: 0.2 }}
              onClick={() => scroll('left')}
              className="absolute left-0 top-0 bottom-6 w-12 md:w-14 z-20 flex items-center justify-center bg-gradient-to-r from-black/70 to-transparent hover:from-black/90 text-white cursor-pointer rounded-r-2xl"
              aria-label="Scroll left"
            >
              <div className="w-9 h-9 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-colors">
                <FiChevronLeft size={20} />
              </div>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Right Arrow */}
        <AnimatePresence>
          {isHovered && showRight && (
            <motion.button
              key="right-arrow"
              initial={{ opacity: 0, x: 4 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 4 }}
              transition={{ duration: 0.2 }}
              onClick={() => scroll('right')}
              className="absolute right-0 top-0 bottom-6 w-12 md:w-14 z-20 flex items-center justify-center bg-gradient-to-l from-black/70 to-transparent hover:from-black/90 text-white cursor-pointer rounded-l-2xl"
              aria-label="Scroll right"
            >
              <div className="w-9 h-9 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-colors">
                <FiChevronRight size={20} />
              </div>
            </motion.button>
          )}
        </AnimatePresence>

        {/* The actual scrollable track */}
        <div
          ref={scrollRef}
          className="flex flex-row gap-4 overflow-x-auto overflow-y-visible pb-6 scroll-smooth"
          style={{
            paddingLeft: 'clamp(1.5rem, 4vw, 4rem)',
            paddingRight: 'clamp(1.5rem, 4vw, 4rem)',
            msOverflowStyle: 'none',
            scrollbarWidth: 'none',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {loading ? (
            Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="movie-card-wrapper flex-shrink-0"
                style={{ width: '160px' }}
              >
                <MovieCardSkeleton />
              </div>
            ))
          ) : (
            movies.map((movie) => (
              <div
                key={movie.id}
                className="movie-card-wrapper flex-shrink-0"
                style={{ width: 'clamp(140px, 15vw, 240px)' }}
              >
                <MovieCard movie={movie} mediaType={mediaType} />
              </div>
            ))
          )}
        </div>
      </div>
    </motion.section>
  );
};

export default MovieRow;
