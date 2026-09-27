import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiPlay, FiPlus, FiCheck, FiStar, FiClock,
  FiCalendar, FiGlobe, FiArrowLeft, FiExternalLink, FiLoader
} from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import MovieRow from '../components/rows/MovieRow';
import { DetailsSkeleton } from '../components/common/Skeleton';
import {
  getMovieDetails, getTVDetails, getBackdropUrl, getPosterUrl,
  getProfileUrl,
} from '../services/tmdb';
import { useFavorites } from '../contexts/FavoritesContext';
import { formatRuntime, formatDate, formatCurrency } from '../utils';
import type { Movie } from '../types';
import useTrailer from '../hooks/useTrailer';
import TrailerModal from '../components/common/TrailerModal';

const DetailsPage: React.FC = () => {
  const { type = 'movie', id } = useParams<{ type: string; id: string }>();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [media, setMedia] = useState<Movie | null>(null);
  const [loading, setLoading] = useState(true);
  const [imgError, setImgError] = useState(false);
  const { trailerKey, trailerOpen, loading: trailerLoading, openTrailer, closeTrailer } = useTrailer();

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setMedia(null);
    const fetch = type === 'tv' ? getTVDetails : getMovieDetails;
    fetch(Number(id))
      .then(setMedia)
      .catch(console.error)
      .finally(() => setLoading(false));
    window.scrollTo(0, 0);
  }, [id, type]);

  if (loading) return <MainLayout><DetailsSkeleton /></MainLayout>;
  if (!media) return (
    <MainLayout>
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-2xl mb-4">Movie not found</p>
          <button onClick={() => navigate(-1)} className="btn-primary">Go Back</button>
        </div>
      </div>
    </MainLayout>
  );

  const title = media.title || media.name || '';
  const releaseDate = media.release_date || media.first_air_date;
  const isInList = isFavorite(media.id, type as 'movie' | 'tv');
  // Trailer is fetched on-demand by the useTrailer hook when the user clicks the trailer button.
  const director = media.credits?.crew?.find(c => c.job === 'Director');
  const cast = media.credits?.cast?.slice(0, 8) || [];
  const similarMovies = media.similar?.results?.slice(0, 12) || [];
  const recommendations = media.recommendations?.results?.slice(0, 12) || [];

  const handleToggleList = () => {
    toggleFavorite({
      movieId: media.id,
      mediaType: type as 'movie' | 'tv',
      title,
      poster_path: media.poster_path,
      backdrop_path: media.backdrop_path,
      vote_average: media.vote_average,
      release_date: releaseDate,
    });
  };

  // Open trailer: prefer inline video data, fall back to on-demand fetch
  const handleOpenTrailer = () => {
    openTrailer(media.id, type as 'movie' | 'tv', media);
  };

  return (
    <MainLayout>
      <div className="relative w-full overflow-hidden">
        {/* Ambient Backdrop — bleeds under fixed header */}
        <div className="absolute -top-[var(--header-height)] left-0 right-0 h-[480px] sm:h-[560px] md:h-[640px] overflow-hidden pointer-events-none z-0">
          <img
            src={getBackdropUrl(media.backdrop_path, 'original')}
            alt={title}
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-cv-dark via-cv-dark/80 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-cv-dark/90 via-cv-dark/60 to-transparent" />
        </div>

        {/* Details Content Container: page-content-padding (Desktop: 32-40px, Tablet: 24-32px, Mobile: 20-24px) */}
        <div className="cv-container relative z-10 page-content-padding pb-6 sm:pb-8">
          {/* Back button */}
          <div className="mb-4 sm:mb-5">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 glass rounded-lg px-3.5 py-1.5 text-xs sm:text-sm hover:bg-white/10 transition-all text-white/90 hover:text-white cursor-pointer"
              id="details-back-btn"
            >
              <FiArrowLeft size={16} /> Back
            </button>
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col md:flex-row gap-6 md:gap-8 lg:gap-10"
          >
            {/* Poster: 2:3 aspect ratio, Desktop width 260-280px */}
            <div className="flex-shrink-0 w-44 sm:w-56 md:w-64 lg:w-[270px]">
              <div className="rounded-xl overflow-hidden shadow-2xl shadow-black/60 aspect-[2/3] w-full border border-white/10 bg-cv-card">
                <img
                  src={imgError ? 'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image' : getPosterUrl(media.poster_path)}
                  alt={title}
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="font-inter font-black text-2xl sm:text-3xl md:text-4xl lg:text-5xl mb-2.5 sm:mb-3 text-shadow leading-tight">{title}</h1>

              {/* Meta row: 8-12px vertical spacing */}
              <div className="flex flex-wrap items-center gap-3 mb-2.5 sm:mb-3">
                <span className="flex items-center gap-1 text-cv-gold font-bold text-sm sm:text-base">
                  <FiStar size={16} fill="currentColor" />
                  {media.vote_average?.toFixed(1)} / 10
                </span>
                {releaseDate && (
                  <span className="flex items-center gap-1 text-white/60 text-xs sm:text-sm">
                    <FiCalendar size={14} />
                    {formatDate(releaseDate)}
                  </span>
                )}
                {media.runtime && (
                  <span className="flex items-center gap-1 text-white/60 text-xs sm:text-sm">
                    <FiClock size={14} />
                    {formatRuntime(media.runtime)}
                  </span>
                )}
                {media.number_of_seasons && (
                  <span className="text-white/60 text-xs sm:text-sm">{media.number_of_seasons} Season{media.number_of_seasons !== 1 ? 's' : ''}</span>
                )}
                {media.original_language && (
                  <span className="flex items-center gap-1 text-white/60 text-xs sm:text-sm">
                    <FiGlobe size={14} />
                    {media.original_language.toUpperCase()}
                  </span>
                )}
              </div>

              {/* Genres: 8-12px vertical spacing */}
              {media.genres && media.genres.length > 0 && (
                <div className={`flex flex-wrap gap-2 ${media.tagline ? 'mb-2' : 'mb-2.5 sm:mb-3'}`}>
                  {media.genres.map(g => (
                    <span key={g.id} className="chip">{g.name}</span>
                  ))}
                </div>
              )}

              {/* Tagline: 8-12px vertical spacing */}
              {media.tagline && (
                <p className="text-white/50 italic text-xs sm:text-sm mb-2.5 sm:mb-3">"{media.tagline}"</p>
              )}

              {/* Overview: 8-12px vertical spacing */}
              <p className="text-white/80 leading-relaxed text-sm sm:text-base mb-2.5 sm:mb-3 max-w-2xl">{media.overview}</p>

              {/* Director: 12-16px before buttons */}
              {director && (
                <p className="text-xs sm:text-sm text-white/60 mb-3.5 sm:mb-4">
                  <span className="text-white font-medium">Director: </span>{director.name}
                </p>
              )}

              {/* Action buttons: 12-16px gap, consistent h-11 sm:h-12 height */}
              <div className={`flex flex-wrap items-center gap-3 sm:gap-3.5 md:gap-4 ${(media.budget || media.revenue) ? 'mb-4 sm:mb-5' : ''}`}>
                <motion.button
                  onClick={() => navigate(`/watch/${type}/${media.id}`)}
                  className="btn-primary h-11 sm:h-12 px-6 sm:px-7 text-sm sm:text-base flex items-center justify-center gap-2.5 whitespace-nowrap shadow-lg shadow-cv-red/25 cursor-pointer"
                  whileHover={{ scale: 1.03, translateY: -2 }}
                  whileTap={{ scale: 0.98, translateY: 0 }}
                  id="details-play-btn"
                >
                  <FiPlay size={18} fill="currentColor" />
                  <span>Play</span>
                </motion.button>

                <motion.button
                  onClick={handleOpenTrailer}
                  disabled={trailerLoading}
                  className="btn-secondary h-11 sm:h-12 px-5 sm:px-6 text-sm sm:text-base flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
                  whileHover={{ scale: 1.03, translateY: -2 }}
                  whileTap={{ scale: 0.98, translateY: 0 }}
                  id="trailer-btn"
                >
                  {trailerLoading ? (
                    <>
                      <FiLoader size={18} className="animate-spin" />
                      <span>Loading…</span>
                    </>
                  ) : (
                    <>
                      <FiExternalLink size={18} />
                      <span>Trailer</span>
                    </>
                  )}
                </motion.button>

                <motion.button
                  onClick={handleToggleList}
                  className={`btn-secondary h-11 sm:h-12 px-5 sm:px-6 text-sm sm:text-base flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer ${
                    isInList ? '!bg-cv-red !border-cv-red text-white' : ''
                  }`}
                  whileHover={{ scale: 1.03, translateY: -2 }}
                  whileTap={{ scale: 0.98, translateY: 0 }}
                  id="details-my-list-btn"
                >
                  {isInList ? (
                    <>
                      <FiCheck size={18} />
                      <span>In My List</span>
                    </>
                  ) : (
                    <>
                      <FiPlus size={18} />
                      <span>My List</span>
                    </>
                  )}
                </motion.button>
              </div>

              {/* Stats row */}
              {(media.budget || media.revenue) && (
                <div className="flex gap-6 mt-3 sm:mt-4">
                  {media.budget ? (
                    <div>
                      <p className="text-xs text-white/40">Budget</p>
                      <p className="font-semibold text-xs sm:text-sm">{formatCurrency(media.budget)}</p>
                    </div>
                  ) : null}
                  {media.revenue ? (
                    <div>
                      <p className="text-xs text-white/40">Revenue</p>
                      <p className="font-semibold text-xs sm:text-sm text-green-400">{formatCurrency(media.revenue)}</p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </motion.div>

          {/* Cast: Detail -> 24-32px -> Cast heading -> 8-12px -> Cast members */}
          {cast.length > 0 && (
            <section className="detail-section-cast">
              <h2 className="font-inter font-bold text-lg sm:text-xl md:text-2xl mb-2 sm:mb-2.5 md:mb-3">Cast</h2>
              <div className="flex gap-4 sm:gap-5 overflow-x-auto no-scrollbar pb-2">
                {cast.map(actor => (
                  <div key={actor.credit_id} className="flex-shrink-0 w-20 sm:w-24 text-center">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden mx-auto mb-2 bg-cv-card border-2 border-white/10">
                      <img
                        src={getProfileUrl(actor.profile_path, 'w185')}
                        alt={actor.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${actor.name}`; }}
                      />
                    </div>
                    <p className="text-xs sm:text-sm font-medium truncate">{actor.name}</p>
                    <p className="text-[11px] sm:text-xs text-white/40 truncate mt-1">{actor.character}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Similar: Cast -> 24-32px -> Similar */}
          {similarMovies.length > 0 && (
            <div className="detail-section-similar">
              <MovieRow title="Similar" movies={similarMovies} mediaType={type as 'movie' | 'tv'} contained={false} />
            </div>
          )}

          {/* Recommendations: Similar -> 40-48px (mobile: 28-36px) -> Recommended */}
          {recommendations.length > 0 && (
            <div className="detail-section-recommended">
              <MovieRow title="Recommended" movies={recommendations} mediaType={type as 'movie' | 'tv'} contained={false} />
            </div>
          )}
        </div>
      </div>

      {/* Trailer Modal */}
      <TrailerModal isOpen={trailerOpen} trailerKey={trailerKey} onClose={closeTrailer} />
    </MainLayout>
  );
};

export default DetailsPage;
