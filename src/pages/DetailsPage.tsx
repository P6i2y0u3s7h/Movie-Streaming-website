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
  getProfileUrl, formatTmdbError,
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
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [imgError, setImgError] = useState(false);
  const { trailerKey, trailerOpen, loading: trailerLoading, openTrailer, closeTrailer } = useTrailer();

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setFetchError(null);
    setMedia(null);
    const fetch = type === 'tv' ? getTVDetails : getMovieDetails;
    fetch(Number(id))
      .then(setMedia)
      .catch((err) => {
        console.error(err);
        setFetchError(formatTmdbError(err));
      })
      .finally(() => setLoading(false));
    window.scrollTo(0, 0);
  }, [id, type, retryCount]);

  if (loading) return <MainLayout><DetailsSkeleton /></MainLayout>;
  if (!media) return (
    <MainLayout>
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="text-center max-w-md">
          <p className="text-2xl font-bold mb-2">
            {fetchError ? 'Unable to load title' : 'Movie not found'}
          </p>
          {fetchError && (
            <p className="text-sm text-white/60 mb-6">{fetchError}</p>
          )}
          <div className="flex items-center justify-center gap-3">
            {fetchError && (
              <button
                onClick={() => setRetryCount((c) => c + 1)}
                className="btn-primary cursor-pointer"
              >
                Retry
              </button>
            )}
            <button onClick={() => navigate(-1)} className="glass px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-white/10 transition-colors cursor-pointer">
              Go Back
            </button>
          </div>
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
        <div className="details-hero-backdrop">
          <img
            src={getBackdropUrl(media.backdrop_path, 'original')}
            alt={title}
            width={1280}
            height={720}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover opacity-60"
          />
          <div className="details-hero-overlay" />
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
            className="details-hero-content flex flex-col md:flex-row gap-6 md:gap-8 lg:gap-10"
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
              <h1 className="details-hero-title">{title}</h1>

              {/* Meta row: 8-10px from title, 8px before genres */}
              <div className="details-hero-meta">
                <span className="details-meta-item text-cv-gold font-bold text-sm sm:text-base">
                  <FiStar size={17} fill="currentColor" className="text-cv-gold flex-shrink-0" />
                  <span>{media.vote_average?.toFixed(1)} / 10</span>
                </span>
                {releaseDate && (
                  <span className="details-meta-item text-white/70 text-xs sm:text-sm">
                    <FiCalendar size={16} className="text-white/60 flex-shrink-0" />
                    <span>{formatDate(releaseDate)}</span>
                  </span>
                )}
                {media.runtime ? (
                  <span className="details-meta-item text-white/70 text-xs sm:text-sm">
                    <FiClock size={16} className="text-white/60 flex-shrink-0" />
                    <span>{formatRuntime(media.runtime)}</span>
                  </span>
                ) : null}
                {media.number_of_seasons ? (
                  <span className="details-meta-item text-white/70 text-xs sm:text-sm">
                    <span>{media.number_of_seasons} Season{media.number_of_seasons !== 1 ? 's' : ''}</span>
                  </span>
                ) : null}
                {media.original_language && (
                  <span className="details-meta-item text-white/70 text-xs sm:text-sm">
                    <FiGlobe size={16} className="text-white/60 flex-shrink-0" />
                    <span>{media.original_language.toUpperCase()}</span>
                  </span>
                )}
              </div>

              {/* Genres: 8px from metadata, 6-8px before tagline/overview */}
              {media.genres && media.genres.length > 0 && (
                <div className="details-hero-genres">
                  {media.genres.map(g => (
                    <span key={g.id} className="details-genre-chip">{g.name}</span>
                  ))}
                </div>
              )}

              {/* Tagline: 6-8px from genres, 6px before overview */}
              {media.tagline && (
                <p className="details-hero-tagline">"{media.tagline}"</p>
              )}

              {/* Overview: 6px from tagline, 6px before director */}
              <p className="details-hero-description">{media.overview}</p>

              {/* Director: 6px from overview, 8px before buttons */}
              {director && (
                <p className="details-hero-director">
                  <span className="director-label">Director: </span>
                  <span>{director.name}</span>
                </p>
              )}

              {/* Action buttons: 8px from director, 16px gap between buttons */}
              <div className="details-hero-actions">
                <motion.button
                  onClick={() => navigate(`/watch/${type}/${media.id}`, { state: { movie: media } })}
                  className="details-btn-base details-btn-play"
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
                  className="details-btn-base details-btn-secondary"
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
                  className={`details-btn-base ${
                    isInList ? 'details-btn-active-list' : 'details-btn-secondary'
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

              {/* Stats row: only show if budget or revenue > 0 */}
              {Boolean((media.budget && media.budget > 0) || (media.revenue && media.revenue > 0)) && (
                <div className="flex gap-6 mt-4">
                  {media.budget && media.budget > 0 ? (
                    <div>
                      <p className="text-xs text-white/40">Budget</p>
                      <p className="font-semibold text-xs sm:text-sm">{formatCurrency(media.budget)}</p>
                    </div>
                  ) : null}
                  {media.revenue && media.revenue > 0 ? (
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
