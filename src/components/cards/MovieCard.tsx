import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlay, FiPlus, FiCheck, FiInfo, FiStar, FiLoader } from 'react-icons/fi';
import { getPosterUrl } from '../../services/tmdb';
import { useFavorites } from '../../contexts/FavoritesContext';
import { formatYear } from '../../utils';
import type { Movie } from '../../types';
import useTrailer from '../../hooks/useTrailer';
import TrailerModal from '../common/TrailerModal';

interface MovieCardProps {
  movie: Movie;
  mediaType?: 'movie' | 'tv';
}

const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  mediaType = 'movie',
}) => {
  const [hovered, setHovered] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { trailerKey, trailerOpen, loading: trailerLoading, openTrailer, closeTrailer } = useTrailer();

  const type = (movie.media_type as 'movie' | 'tv') || mediaType;
  const title = movie.title || movie.name || 'Unknown';
  const year = formatYear(movie.release_date || movie.first_air_date);
  const rating = movie.vote_average?.toFixed(1);
  const posterSrc = imgError
    ? 'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image'
    : getPosterUrl(movie.poster_path);
  const isInList = isFavorite(movie.id, type);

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

  const handlePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    openTrailer(movie.id, type, movie);
  };

  const handleInfo = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/${type}/${movie.id}`);
  };

  return (
    <>
      <motion.div
        className="movie-card flex-shrink-0 cursor-pointer group relative select-none w-full"
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        onClick={handleClick}
      >
        {/* Poster Image Container — Standard 2:3 ratio, rounded-2xl, smooth red-border hover */}
        <div
          className="relative w-full rounded-[12px] sm:rounded-[16px] overflow-hidden bg-cv-card border border-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.5)] group-hover:shadow-[0_14px_34px_rgba(229,9,20,0.28)] group-hover:border-cv-red/45 transition-all duration-300"
          style={{ aspectRatio: '2/3' }}
        >
          {/* Loading Skeleton */}
          {imageLoading && (
            <div className="absolute inset-0 skeleton rounded-[12px] sm:rounded-[16px] z-10" />
          )}

          {/* Poster Image with subtle scale on hover */}
          <img
            src={posterSrc}
            alt={title}
            className={`w-full h-full object-cover transition-all duration-500 ease-out group-hover:scale-105 ${
              imageLoading ? 'opacity-0' : 'opacity-100'
            }`}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImgError(true);
              setImageLoading(false);
            }}
            decoding="async"
          />

          {/* Non-hover Compact Rating Badge */}
          {!hovered && !imageLoading && rating && (
            <div className="absolute top-1.5 left-1.5 sm:top-3 sm:left-3 h-[20px] sm:h-[24px] px-1.5 sm:px-2 flex items-center gap-0.5 sm:gap-1 bg-[#08080C]/80 backdrop-blur-md rounded-md sm:rounded-lg border border-white/10 shadow-sm z-10">
              <FiStar size={10} className="text-cv-gold fill-current sm:w-[11px] sm:h-[11px]" />
              <span className="text-[10px] sm:text-[12px] font-bold text-cv-gold leading-none">{rating}</span>
            </div>
          )}

          {/* Non-hover Media Type Tag */}
          {!hovered && !imageLoading && (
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

          {/* Hover Overlay */}
          <AnimatePresence>
            {hovered && (
              <motion.div
                className="absolute inset-0 flex flex-col justify-end p-3.5 z-20 pointer-events-auto"
                style={{
                  background:
                    'linear-gradient(to top, rgba(8,8,12,0.98) 0%, rgba(8,8,12,0.65) 45%, rgba(0,0,0,0.15) 100%)',
                }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {/* Rating Badge on hover */}
                <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 h-[24px] px-2 flex items-center gap-1 bg-[#08080C]/85 backdrop-blur-md rounded-lg border border-white/15">
                  <FiStar size={11} className="text-cv-gold fill-current" />
                  <span className="text-[12px] font-bold text-cv-gold leading-none">{rating}</span>
                </div>

                {/* Media type badge on hover */}
                <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3">
                  <span
                    className={`text-[9.5px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-md border backdrop-blur-md ${
                      type === 'tv'
                        ? 'bg-blue-900/80 text-blue-200 border-blue-400/35'
                        : 'bg-cv-red/80 text-white border-red-400/35 shadow-[0_0_8px_rgba(229,9,20,0.4)]'
                    }`}
                  >
                    {type === 'tv' ? 'TV' : 'Film'}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 mb-2">
                  {/* Play Trailer Button */}
                  <motion.button
                    onClick={handlePlay}
                    className="w-9 h-9 bg-white rounded-full flex items-center justify-center text-black hover:bg-cv-red hover:text-white hover:shadow-[0_0_16px_rgba(229,9,20,0.6)] transition-all duration-200 shadow-lg flex-shrink-0 cursor-pointer"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={`Play trailer for ${title}`}
                    disabled={trailerLoading}
                    title="Play Trailer"
                  >
                    {trailerLoading ? (
                      <FiLoader size={13} className="animate-spin text-cv-red" />
                    ) : (
                      <FiPlay size={15} className="ml-0.5" fill="currentColor" />
                    )}
                  </motion.button>

                  {/* My List Toggle Button */}
                  <motion.button
                    onClick={handleToggleFavorite}
                    className={`w-9 h-9 rounded-full flex items-center justify-center border shadow-lg backdrop-blur-md transition-all duration-200 flex-shrink-0 cursor-pointer ${
                      isInList
                        ? 'bg-cv-red border-cv-red text-white shadow-[0_0_12px_rgba(229,9,20,0.5)]'
                        : 'bg-white/10 border-white/25 text-white hover:bg-white/20 hover:border-white/40'
                    }`}
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={isInList ? 'Remove from list' : 'Add to list'}
                    title={isInList ? 'Remove from List' : 'Add to List'}
                  >
                    {isInList ? <FiCheck size={15} /> : <FiPlus size={15} />}
                  </motion.button>

                  {/* More Info Button */}
                  <motion.button
                    onClick={handleInfo}
                    className="w-9 h-9 bg-white/10 border border-white/25 rounded-full flex items-center justify-center text-white shadow-lg backdrop-blur-md hover:bg-white/20 hover:border-white/40 transition-all duration-200 flex-shrink-0 cursor-pointer"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={`More info about ${title}`}
                    title="More Info"
                  >
                    <FiInfo size={15} />
                  </motion.button>
                </div>

                {/* Title & Year inside hover */}
                <div>
                  <h3 className="text-[13px] font-bold text-white truncate leading-tight">{title}</h3>
                  {year && <p className="text-[11px] text-white/60 mt-0.5 font-medium">{year}</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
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
      </motion.div>

      {/* Trailer Modal */}
      <TrailerModal isOpen={trailerOpen} trailerKey={trailerKey} onClose={closeTrailer} />
    </>
  );
};

export default MovieCard;
