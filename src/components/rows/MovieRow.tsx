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
  isRecommended?: boolean;
}

const MovieRow: React.FC<MovieRowProps> = ({
  title,
  movies,
  loading = false,
  mediaType = 'movie',
  contained = true,
  isRecommended = false,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [showLeft, setShowLeft] = useState(false);
  const [showRight, setShowRight] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const isRec = isRecommended || title.toLowerCase().includes('recommended');
  const headerGapClass = isRec ? 'gap-4 md:gap-5' : 'gap-3 sm:gap-3.5 md:gap-4';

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
    <div className={`relative w-full flex flex-col ${headerGapClass}`}>
      {/* Section Header */}
      <div className="flex items-center justify-between">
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

        {/* Left Navigation Arrow — 40-44px square, 12-16px inside edge */}
        <AnimatePresence>
          {showLeft && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
              onClick={() => scroll('left')}
              className={`absolute left-3 sm:left-3.5 md:left-4 top-[42%] -translate-y-1/2 z-20 w-10 h-10 md:w-11 md:h-11 rounded-full bg-black/80 hover:bg-cv-red border border-white/20 hover:border-cv-red text-white flex items-center justify-center shadow-xl backdrop-blur-md transition-colors cursor-pointer ${
                isHovered ? 'opacity-100' : 'opacity-0 sm:opacity-80'
              }`}
              aria-label={`Scroll ${title} left`}
            >
              <FiChevronLeft size={22} className="-translate-x-0.5" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Right Navigation Arrow — 40-44px square, 12-16px inside edge */}
        <AnimatePresence>
          {showRight && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.2 }}
              onClick={() => scroll('right')}
              className={`absolute right-3 sm:right-3.5 md:right-4 top-[42%] -translate-y-1/2 z-20 w-10 h-10 md:w-11 md:h-11 rounded-full bg-black/80 hover:bg-cv-red border border-white/20 hover:border-cv-red text-white flex items-center justify-center shadow-xl backdrop-blur-md transition-colors cursor-pointer ${
                isHovered ? 'opacity-100' : 'opacity-0 sm:opacity-80'
              }`}
              aria-label={`Scroll ${title} right`}
            >
              <FiChevronRight size={22} className="translate-x-0.5" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Scrollable Track */}
        <div
          ref={scrollRef}
          className="movie-row-track no-scrollbar"
        >
          {loading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="movie-card-wrapper flex-shrink-0 w-[160px] xs:w-[170px] sm:w-[195px] md:w-[210px] lg:w-[225px] xl:w-[230px]"
              >
                <MovieCardSkeleton />
              </div>
            ))
          ) : movies && movies.length > 0 ? (
            movies.map((movie) => (
              <div
                key={movie.id}
                className="movie-card-wrapper flex-shrink-0 w-[160px] xs:w-[170px] sm:w-[195px] md:w-[210px] lg:w-[225px] xl:w-[230px]"
              >
                <MovieCard movie={movie} mediaType={mediaType} />
              </div>
            ))
          ) : (
            <div className="py-6 px-4 text-white/50 text-sm italic">
              No titles available right now.
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <motion.section
      className="movie-section-row relative w-full"
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35 }}
    >
      {contained ? <div className="cv-container">{content}</div> : content}
    </motion.section>
  );
};

export default MovieRow;
