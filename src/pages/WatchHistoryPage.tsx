import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiClock,
  FiTrash2,
  FiPlay,
  FiFilm,
  FiCheckCircle,
} from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { useWatchHistory } from '../contexts/WatchHistoryContext';
import { getBackdropUrl, getPosterUrl } from '../services/tmdb';
import type { WatchHistoryItem } from '../types';
import { formatDate } from '../utils';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/common/ConfirmModal';

const WatchHistoryPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { activeProfile } = useProfile();
  const { history: items, loading, removeFromHistory, clearHistory } = useWatchHistory();
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleRemoveItem = async (e: React.MouseEvent, item: WatchHistoryItem) => {
    e.stopPropagation();
    try {
      await removeFromHistory(item.movieId, item.mediaType);
      toast.success(`Removed "${item.title}" from history`);
    } catch (err) {
      console.error('Failed to remove item:', err);
      toast.error('Could not remove from watch history');
    }
  };

  const handleClearAll = async () => {
    try {
      await clearHistory();
      setConfirmOpen(false);
      toast.success('Watch history cleared for this profile');
    } catch (err) {
      console.error('Failed to clear watch history:', err);
      toast.error('Failed to clear watch history');
    }
  };

  return (
    <MainLayout>
      <div className="cv-container pt-5 sm:pt-6 pb-16">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-cv-red/10 border border-cv-red/20 flex items-center justify-center text-cv-red shadow-lg shadow-cv-red/10">
              <FiClock size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-inter font-black text-2xl sm:text-3xl text-white tracking-tight">
                  Watch History
                </h1>
                {activeProfile && (
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 border border-white/10">
                    {activeProfile.name}
                  </span>
                )}
              </div>
              <p className="text-white/40 text-xs sm:text-sm mt-0.5">
                {items.length} {items.length === 1 ? 'title' : 'titles'} watched on this profile
              </p>
            </div>
          </div>

          {items.length > 0 && (
            <button
              onClick={() => setConfirmOpen(true)}
              className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors bg-red-500/10 hover:bg-red-500/20 px-4 py-2.5 rounded-xl border border-red-500/20 cursor-pointer self-start sm:self-auto"
            >
              <FiTrash2 size={15} />
              Clear History
            </button>
          )}
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 bg-cv-card rounded-2xl animate-pulse border border-white/5"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          /* Empty State as requested */
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20 px-4 flex flex-col items-center justify-center"
          >
            <div className="w-20 h-20 rounded-full bg-white/[0.03] border border-white/10 flex items-center justify-center text-white/30 mb-6 text-4xl shadow-inner">
              🍿
            </div>
            <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">
              No watch history yet.
            </h2>
            <p className="text-white/40 text-sm max-w-md mb-8 leading-relaxed">
              Movies and TV shows watched on the{' '}
              <strong className="text-white/70">{activeProfile?.name || 'active'}</strong> profile
              will appear here so you can easily continue watching or revisit them.
            </p>
            <button
              onClick={() => navigate('/movies')}
              className="btn-primary inline-flex items-center gap-2.5 text-sm !px-6 !py-3 !rounded-xl shadow-lg shadow-cv-red/20"
            >
              <FiFilm size={16} />
              Browse Movies
            </button>
          </motion.div>
        ) : (
          /* Watch History Items */
          <div className="space-y-4">
            <AnimatePresence>
              {items.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => navigate(`/watch/${item.mediaType}/${item.movieId}`)}
                  className="glass rounded-2xl overflow-hidden flex flex-col sm:flex-row gap-4 p-4 hover:border-white/20 transition-all items-start sm:items-center cursor-pointer group relative border border-white/5 hover:shadow-xl hover:shadow-cv-dark/80"
                >
                  {/* Poster / Backdrop with play overlay */}
                  <div className="w-full sm:w-44 aspect-video sm:aspect-backdrop rounded-xl overflow-hidden flex-shrink-0 relative bg-cv-card">
                    <img
                      src={
                        item.backdrop_path
                          ? getBackdropUrl(item.backdrop_path, 'w300')
                          : getPosterUrl(item.poster_path, 'w300')
                      }
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://via.placeholder.com/300x168/1A1A2E/E50914?text=No+Image';
                      }}
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-cv-red text-white flex items-center justify-center shadow-lg">
                        <FiPlay size={18} className="translate-x-0.5" />
                      </div>
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-white/10 text-white/70 border border-white/10">
                        {item.mediaType}
                      </span>
                      {item.progress && item.progress > 0 ? (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                          {item.progress}% Completed
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/20 flex items-center gap-1">
                          <FiCheckCircle size={10} /> Watched
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-base sm:text-lg text-white mt-1.5 truncate group-hover:text-cv-red transition-colors">
                      {item.title}
                    </h3>

                    {/* Progress Bar (if available) */}
                    {item.progress !== undefined && item.progress > 0 && (
                      <div className="w-full max-w-xs h-1.5 bg-white/10 rounded-full overflow-hidden mt-2">
                        <div
                          className="h-full bg-cv-red rounded-full"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    )}

                    <p className="text-xs text-white/40 mt-2 flex items-center gap-1.5">
                      <FiClock size={12} />
                      Watched on {formatDate(item.watchedAt as string)}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                    {/* Continue Watching / Play Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/watch/${item.mediaType}/${item.movieId}`);
                      }}
                      className="flex items-center gap-2 text-xs font-semibold bg-white/10 hover:bg-cv-red hover:text-white text-white/90 px-3.5 py-2 rounded-xl transition-all cursor-pointer"
                    >
                      <FiPlay size={13} />
                      <span>Continue Watching</span>
                    </button>

                    {/* Remove from History Button */}
                    <button
                      onClick={(e) => handleRemoveItem(e, item)}
                      className="p-2 text-white/40 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors cursor-pointer"
                      title="Remove from history"
                      aria-label="Remove from history"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Clear All Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleClearAll}
        title="Clear Watch History"
        message={`Are you sure you want to clear the entire watch history for the "${activeProfile?.name || 'active'}" profile? This action cannot be undone.`}
        confirmText="Clear History"
        isDestructive={true}
      />
    </MainLayout>
  );
};

export default WatchHistoryPage;
