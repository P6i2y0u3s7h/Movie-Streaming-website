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
        className="movie-card movie-card-hover flex-shrink-0 cursor-pointer group relative select-none"
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        onClick={handleClick}
        style={{ width: '100%' }}
      >
        {/* Poster Image Container — 2:3 ratio */}
        <div className="relative w-full rounded-[14px] overflow-hidden bg-cv-card border border-white/5 shadow-md group-hover:shadow-2xl group-hover:border-white/15 transition-shadow duration-300" style={{ aspectRatio: '2/3' }}>

          {/* Loading Skeleton */}
          {imageLoading && (
            <div className="absolute inset-0 skeleton rounded-[14px] z-10" />
          )}

          {/* Poster Image */}
          <img
            src={posterSrc}
            alt={title}
            className={`w-full h-full object-cover transition-opacity duration-500 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImgError(true);
              setImageLoading(false);
            }}
            loading="lazy"
          />

          {/* Rating badge — shown when NOT hovered */}
          {!hovered && !imageLoading && (
            <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 h-[26px] px-2 flex items-center gap-1 bg-black/75 backdrop-blur-sm rounded-lg border border-white/10 shadow-sm">
              <FiStar size={11} className="text-cv-gold fill-current" />
              <span className="text-[12px] sm:text-[13px] font-bold text-cv-gold leading-none">{rating}</span>
            </div>
          )}

          {/* Hover Overlay */}
          <AnimatePresence>
            {hovered && (
              <motion.div
                className="absolute inset-0 flex flex-col justify-end p-3 z-20"
                style={{ background: 'linear-gradient(to top, rgba(10,10,15,0.97) 0%, rgba(10,10,15,0.6) 50%, rgba(0,0,0,0.15) 100%)' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {/* Rating Badge on hover */}
                <div className="absolute top-2.5 left-2.5 sm:top-3 sm:left-3 h-[26px] px-2 flex items-center gap-1 bg-black/75 backdrop-blur-md rounded-lg border border-white/10">
                  <FiStar size={11} className="text-cv-gold fill-current" />
                  <span className="text-[12px] sm:text-[13px] font-bold text-cv-gold leading-none">{rating}</span>
                </div>

                {/* Media type badge */}
                <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3">
                  <span className={`text-[10px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded ${type === 'tv' ? 'bg-blue-500/30 text-blue-300' : 'bg-cv-red/30 text-red-300'}`}>
                    {type === 'tv' ? 'TV' : 'Film'}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2 mb-2.5">
                  <motion.button
                    onClick={handlePlay}
                    className="w-9 h-9 bg-white rounded-full flex items-center justify-center text-black hover:bg-cv-red hover:text-white transition-colors duration-200 shadow-lg flex-shrink-0"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={`Play trailer for ${title}`}
                    disabled={trailerLoading}
                  >
                    {trailerLoading
                      ? <FiLoader size={13} className="animate-spin" />
                      : <FiPlay size={15} className="ml-0.5" fill="currentColor" />
                    }
                  </motion.button>

                  <motion.button
                    onClick={handleToggleFavorite}
                    className={`w-9 h-9 rounded-full flex items-center justify-center border shadow-lg backdrop-blur-sm transition-colors duration-200 flex-shrink-0 ${
                      isInList
                        ? 'bg-cv-red border-cv-red text-white'
                        : 'bg-white/10 border-white/25 text-white hover:bg-white/20'
                    }`}
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={isInList ? 'Remove from list' : 'Add to list'}
                  >
                    {isInList ? <FiCheck size={15} /> : <FiPlus size={15} />}
                  </motion.button>

                  <motion.button
                    onClick={handleInfo}
                    className="w-9 h-9 bg-white/10 border border-white/25 rounded-full flex items-center justify-center text-white shadow-lg backdrop-blur-sm hover:bg-white/20 transition-colors duration-200 flex-shrink-0"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={`More info about ${title}`}
                  >
                    <FiInfo size={15} />
                  </motion.button>
                </div>

                {/* Title & Year */}
                <div>
                  <h3 className="text-[13px] font-bold text-white truncate leading-tight">{title}</h3>
                  {year && <p className="text-[11px] text-white/50 mt-0.5 font-medium">{year}</p>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Info below card */}
        <div className="mt-2 sm:mt-2.5 px-0.5">
          <p className="text-[14px] sm:text-[16px] font-semibold text-white truncate leading-snug">{title}</p>
          <div className="flex items-center gap-1.5 mt-1 sm:mt-1.5">
            {year && <span className="text-[13px] sm:text-[14px] text-cv-muted font-normal">{year}</span>}
            <span className={`text-[11px] sm:text-[12px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${type === 'tv' ? 'bg-blue-500/20 text-blue-400' : 'bg-cv-red/20 text-cv-red'}`}>
              {type === 'tv' ? 'TV' : 'Movie'}
            </span>
          </div>
        </div>
      </motion.div>

      {/* Trailer Modal — rendered outside card to avoid z-index clipping */}
      <TrailerModal isOpen={trailerOpen} trailerKey={trailerKey} onClose={closeTrailer} />
    </>
  );
};

export default MovieCard;
