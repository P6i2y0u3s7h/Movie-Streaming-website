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
    <MainLayout hero>
      {/* Backdrop */}
      <div className="relative">
        <div className="w-full h-[50vh] md:h-[70vh] relative overflow-hidden">
          <img
            src={getBackdropUrl(media.backdrop_path, 'original')}
            alt={title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-cv-dark via-cv-dark/40 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-cv-dark/60 to-transparent" />

          {/* Back button */}
          <button
            onClick={() => navigate(-1)}
            className="absolute top-[calc(var(--header-height)+1rem)] left-6 md:left-12 flex items-center gap-2 glass rounded-lg px-4 py-2 text-sm hover:bg-white/10 transition-all z-10"
          >
            <FiArrowLeft size={16} /> Back
          </button>
        </div>

        {/* Details Content */}
        <div className="cv-container relative z-10 -mt-32 md:-mt-48">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="flex flex-col md:flex-row gap-6 md:gap-10"
          >
            {/* Poster */}
            <div className="flex-shrink-0 w-40 md:w-56">
              <div className="rounded-xl overflow-hidden shadow-2xl shadow-black/60 aspect-poster">
                <img
                  src={imgError ? 'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image' : getPosterUrl(media.poster_path)}
                  alt={title}
                  className="w-full h-full object-cover"
                  onError={() => setImgError(true)}
                />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1">
              <h1 className="font-inter font-black text-3xl md:text-5xl mb-3 text-shadow">{title}</h1>

              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="flex items-center gap-1 text-cv-gold font-bold">
                  <FiStar size={16} fill="currentColor" />
                  {media.vote_average?.toFixed(1)} / 10
                </span>
                {releaseDate && (
                  <span className="flex items-center gap-1 text-white/60 text-sm">
                    <FiCalendar size={14} />
                    {formatDate(releaseDate)}
                  </span>
                )}
                {media.runtime && (
                  <span className="flex items-center gap-1 text-white/60 text-sm">
                    <FiClock size={14} />
                    {formatRuntime(media.runtime)}
                  </span>
                )}
                {media.number_of_seasons && (
                  <span className="text-white/60 text-sm">{media.number_of_seasons} Season{media.number_of_seasons !== 1 ? 's' : ''}</span>
                )}
                {media.original_language && (
                  <span className="flex items-center gap-1 text-white/60 text-sm">
                    <FiGlobe size={14} />
                    {media.original_language.toUpperCase()}
                  </span>
                )}
              </div>

              {/* Genres */}
              <div className="flex flex-wrap gap-2 mb-4">
                {media.genres?.map(g => (
                  <span key={g.id} className="chip">{g.name}</span>
                ))}
              </div>

              {/* Tagline */}
              {media.tagline && (
                <p className="text-white/50 italic text-sm mb-3">"{media.tagline}"</p>
              )}

              {/* Overview */}
              <p className="text-white/80 leading-relaxed mb-6 max-w-2xl">{media.overview}</p>

              {/* Director */}
              {director && (
                <p className="text-sm text-white/60 mb-6">
                  <span className="text-white font-medium">Director: </span>{director.name}
                </p>
              )}

              {/* Action buttons */}
              <div className="flex flex-wrap items-center gap-3.5 mb-6">
                <motion.button
                  onClick={() => navigate(`/watch/${type}/${media.id}`)}
                  className="btn-primary !px-7 !py-3.5 text-base flex items-center gap-2.5 whitespace-nowrap shadow-lg shadow-cv-red/25"
                  whileHover={{ scale: 1.03, translateY: -2 }}
                  whileTap={{ scale: 0.98, translateY: 0 }}
                  id="details-play-btn"
                >
                  <FiPlay size={19} fill="currentColor" />
                  <span>Play</span>
                </motion.button>

                <motion.button
                  onClick={handleOpenTrailer}
                  disabled={trailerLoading}
                  className="btn-secondary !px-6 !py-3.5 text-base flex items-center gap-2.5 whitespace-nowrap"
                  whileHover={{ scale: 1.03, translateY: -2 }}
                  whileTap={{ scale: 0.98, translateY: 0 }}
                  id="trailer-btn"
                >
                  {trailerLoading ? (
                    <>
                      <FiLoader size={19} className="animate-spin" />
                      <span>Loading…</span>
                    </>
                  ) : (
                    <>
                      <FiExternalLink size={19} />
                      <span>Trailer</span>
                    </>
                  )}
                </motion.button>

                <motion.button
                  onClick={handleToggleList}
                  className={`btn-secondary !px-6 !py-3.5 text-base flex items-center gap-2.5 whitespace-nowrap cursor-pointer ${
                    isInList ? '!bg-cv-red !border-cv-red text-white' : ''
                  }`}
                  whileHover={{ scale: 1.03, translateY: -2 }}
                  whileTap={{ scale: 0.98, translateY: 0 }}
                  id="details-my-list-btn"
                >
                  {isInList ? (
                    <>
                      <FiCheck size={19} />
                      <span>In My List</span>
                    </>
                  ) : (
                    <>
                      <FiPlus size={19} />
                      <span>My List</span>
                    </>
                  )}
                </motion.button>
              </div>

              {/* Stats row */}
              {(media.budget || media.revenue) && (
                <div className="flex gap-6">
                  {media.budget ? (
                    <div>
                      <p className="text-xs text-white/40">Budget</p>
                      <p className="font-semibold text-sm">{formatCurrency(media.budget)}</p>
                    </div>
                  ) : null}
                  {media.revenue ? (
                    <div>
                      <p className="text-xs text-white/40">Revenue</p>
                      <p className="font-semibold text-sm text-green-400">{formatCurrency(media.revenue)}</p>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </motion.div>

          {/* Cast */}
          {cast.length > 0 && (
            <section className="mt-8 sm:mt-10">
              <h2 className="font-inter font-bold text-lg sm:text-xl mb-3">Cast</h2>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {cast.map(actor => (
                  <div key={actor.credit_id} className="flex-shrink-0 w-20 sm:w-24 text-center">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden mx-auto mb-1.5 bg-cv-card border-2 border-white/10">
                      <img
                        src={getProfileUrl(actor.profile_path, 'w185')}
                        alt={actor.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${actor.name}`; }}
                      />
                    </div>
                    <p className="text-xs font-medium truncate">{actor.name}</p>
                    <p className="text-[11px] text-white/40 truncate">{actor.character}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Similar */}
          {similarMovies.length > 0 && (
            <div className="mt-6 sm:mt-8">
              <MovieRow title="Similar" movies={similarMovies} mediaType={type as 'movie' | 'tv'} contained={false} />
            </div>
          )}

          {/* Recommendations */}
          {recommendations.length > 0 && (
            <div className="mt-2">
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
