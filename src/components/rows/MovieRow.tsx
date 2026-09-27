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
  contained?: boolean;
}

const MovieRow: React.FC<MovieRowProps> = ({
  title,
  movies,
  loading = false,
  mediaType = 'movie',
  contained = true,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setShowLeft(scrollLeft > 10);
    setShowRight(scrollLeft < scrollWidth - clientWidth - 10);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const timer = setTimeout(checkScroll, 150);
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, movies, loading]);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    // Scroll by ~75% of visible container width for smooth pagination
    const scrollAmount = Math.max(el.clientWidth * 0.75, 200);
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  const content = (
    <div className="relative w-full">
      {/* Section Header */}
      <div className="mb-3 sm:mb-3.5 flex items-center justify-between">
        <h2 className="font-inter font-bold text-xl sm:text-[23px] md:text-[25px] text-white tracking-tight flex items-center gap-2">
          {title}
        </h2>
      </div>

      {/* Carousel Track & Arrow Navigation Wrapper */}
      <div
        className="relative group/row"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Left Fade Gradient */}
        <div
          className="absolute left-0 top-0 bottom-3 w-8 sm:w-12 md:w-16 pointer-events-none z-10 transition-opacity duration-300 rounded-l-xl"
          style={{
            background: 'linear-gradient(to right, rgba(10,10,15,0.9) 0%, transparent 100%)',
            opacity: showLeft ? 1 : 0,
          }}
        />

        {/* Right Fade Gradient */}
        <div
          className="absolute right-0 top-0 bottom-3 w-8 sm:w-12 md:w-16 pointer-events-none z-10 transition-opacity duration-300 rounded-r-xl"
          style={{
            background: 'linear-gradient(to left, rgba(10,10,15,0.9) 0%, transparent 100%)',
            opacity: showRight ? 1 : 0,
          }}
        />

        {/* Left Navigation Arrow */}
        <AnimatePresence>
          {showLeft && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
              onClick={() => scroll('left')}
              className={`absolute left-1 sm:left-2 top-[42%] -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-black/80 hover:bg-cv-red border border-white/20 hover:border-cv-red text-white flex items-center justify-center shadow-xl backdrop-blur-md transition-colors cursor-pointer ${
                isHovered ? 'opacity-100' : 'opacity-0 sm:opacity-80'
              }`}
              aria-label={`Scroll ${title} left`}
            >
              <FiChevronLeft size={20} className="-translate-x-0.5" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Right Navigation Arrow */}
        <AnimatePresence>
          {showRight && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
              onClick={() => scroll('right')}
              className={`absolute right-1 sm:right-2 top-[42%] -translate-y-1/2 z-20 w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-black/80 hover:bg-cv-red border border-white/20 hover:border-cv-red text-white flex items-center justify-center shadow-xl backdrop-blur-md transition-colors cursor-pointer ${
                isHovered ? 'opacity-100' : 'opacity-0 sm:opacity-80'
              }`}
              aria-label={`Scroll ${title} right`}
            >
              <FiChevronRight size={20} className="translate-x-0.5" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Scrollable Track */}
        <div
          ref={scrollRef}
          className="flex flex-row gap-3.5 sm:gap-4 md:gap-[18px] overflow-x-auto overflow-y-visible pt-1 pb-3 scroll-smooth no-scrollbar"
          style={{
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="movie-card-wrapper flex-shrink-0 w-[165px] xs:w-[175px] sm:w-[195px] md:w-[210px] lg:w-[225px] xl:w-[235px]"
              >
                <MovieCardSkeleton />
              </div>
            ))
          ) : (
            movies.map((movie) => (
              <div
                key={movie.id}
                className="movie-card-wrapper flex-shrink-0 w-[165px] xs:w-[175px] sm:w-[195px] md:w-[210px] lg:w-[225px] xl:w-[235px]"
              >
                <MovieCard movie={movie} mediaType={mediaType} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  return (
    <motion.section
      className="movie-section-row relative w-full overflow-hidden"
      initial={{ opacity: 0, y: 15 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-20px' }}
      transition={{ duration: 0.35 }}
    >
      {contained ? <div className="cv-container">{content}</div> : content}
    </motion.section>
  );
};

export default MovieRow;
