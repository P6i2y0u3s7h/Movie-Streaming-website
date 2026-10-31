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
    const scrollAmount = el.clientWidth;
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  const cleanTitle = title.replace(/^[\p{Emoji}\u200d\uFE0F\s]+/u, '').trim() || title;

  const content = (
      <div className="relative w-full flex flex-col gap-3 sm:gap-4">
        {/* ── CineVault Signature Section Header ── */}
        <div className="flex flex-col gap-1.5 select-none">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {/* Signature Red Accent Pill */}
              <span className="w-1 sm:w-1.5 h-5 sm:h-6 bg-gradient-to-b from-cv-red via-red-600 to-rose-700 rounded-full shadow-[0_0_10px_rgba(229,9,20,0.6)] flex-shrink-0" />
              
              <h2 className="font-inter font-black text-lg sm:text-[21px] md:text-[23px] text-white tracking-tight flex items-center gap-2.5">
                {cleanTitle}
              </h2>
            </div>
          </div>

        {/* Signature Cinematic Light Streak */}
        <div className="w-16 sm:w-24 h-[2px] bg-gradient-to-r from-cv-red/80 via-cv-red/25 to-transparent rounded-full ml-3.5 sm:ml-4" />
      </div>

      {/* ── Carousel Track & Arrow Navigation Wrapper ── */}
      <div
        className="relative group/row"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Left Fade Gradient */}
        <div
          className="absolute left-0 top-0 bottom-3 w-8 sm:w-12 md:w-16 pointer-events-none z-10 transition-opacity duration-300 rounded-l-xl"
          style={{
            background: 'linear-gradient(to right, rgba(8,8,12,0.95) 0%, transparent 100%)',
            opacity: showLeft ? 1 : 0,
          }}
        />

        {/* Right Fade Gradient */}
        <div
          className="absolute right-0 top-0 bottom-3 w-8 sm:w-12 md:w-16 pointer-events-none z-10 transition-opacity duration-300 rounded-r-xl"
          style={{
            background: 'linear-gradient(to left, rgba(8,8,12,0.95) 0%, transparent 100%)',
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
              className={`absolute left-2.5 sm:left-3.5 md:left-4 top-[42%] -translate-y-1/2 z-20 w-10 h-10 md:w-11 md:h-11 rounded-full bg-[#08080C]/85 hover:bg-cv-red border border-white/20 hover:border-cv-red text-white flex items-center justify-center shadow-[0_4px_24px_rgba(0,0,0,0.85)] hover:shadow-[0_0_20px_rgba(229,9,20,0.55)] backdrop-blur-md transition-all duration-200 cursor-pointer ${
                isHovered ? 'opacity-100' : 'opacity-0 sm:opacity-85'
              }`}
              aria-label={`Scroll ${title} left`}
            >
              <FiChevronLeft size={22} className="-translate-x-0.5" />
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
              className={`absolute right-2.5 sm:right-3.5 md:right-4 top-[42%] -translate-y-1/2 z-20 w-10 h-10 md:w-11 md:h-11 rounded-full bg-[#08080C]/85 hover:bg-cv-red border border-white/20 hover:border-cv-red text-white flex items-center justify-center shadow-[0_4px_24px_rgba(0,0,0,0.85)] hover:shadow-[0_0_20px_rgba(229,9,20,0.55)] backdrop-blur-md transition-all duration-200 cursor-pointer ${
                isHovered ? 'opacity-100' : 'opacity-0 sm:opacity-85'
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
                className="movie-card-wrapper flex-shrink-0 w-[calc((100%-16px)/2)] xs:w-[calc((100%-32px)/3)] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-64px)/5)] xl:w-[calc((100%-80px)/6)]"
              >
                <MovieCardSkeleton />
              </div>
            ))
          ) : movies && movies.length > 0 ? (
            movies.map((movie) => (
              <div
                key={movie.id}
                className="movie-card-wrapper flex-shrink-0 w-[calc((100%-16px)/2)] xs:w-[calc((100%-32px)/3)] md:w-[calc((100%-32px)/3)] lg:w-[calc((100%-64px)/5)] xl:w-[calc((100%-80px)/6)]"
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
