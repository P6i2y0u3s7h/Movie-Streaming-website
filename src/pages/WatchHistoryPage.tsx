import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiClock, FiTrash2, FiPlay, FiTrendingUp } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useProfile } from '../contexts/ProfileContext';
import { useWatchHistory } from '../contexts/WatchHistoryContext';
import { getPosterUrl } from '../services/tmdb';
import { formatDate } from '../utils';
import type { WatchHistoryItem } from '../types';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/common/ConfirmModal';

const WatchHistoryPage: React.FC = () => {
  const { activeProfile } = useProfile();
  const { history: items, loading, removeFromHistory, clearHistory } = useWatchHistory();
  const navigate = useNavigate();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<WatchHistoryItem | null>(null);

  const handleRemoveItem = async (item: WatchHistoryItem) => {
    try {
      await removeFromHistory(item.movieId, item.mediaType);
      toast.success(`Removed "${item.title}" from history`);
    } catch (err) {
      console.error('Failed to remove item:', err);
      toast.error('Could not remove from watch history');
    } finally {
      setPendingRemove(null);
    }
  };

  const handleClearAll = async () => {
    try {
      await clearHistory();
      setConfirmOpen(false);
      toast.success('Watch history cleared');
    } catch (err) {
      console.error('Failed to clear watch history:', err);
      toast.error('Failed to clear watch history');
    }
  };

  return (
    <MainLayout>
      <div className="cv-container page-content-padding pb-16">
        {/* Header */}
        <div className="page-heading-row flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <FiClock size={24} className="text-cv-red" />
              <h1 className="font-inter font-black text-xl sm:text-2xl md:text-3xl tracking-tight">Watch History</h1>
            </div>
            {activeProfile && (
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/[0.08] text-white/90 border border-white/10 shadow-sm">
                {activeProfile.name}
              </span>
            )}
            <span className="text-white/40 text-xs sm:text-sm font-medium">({items.length} items)</span>
          </div>

          <div className="cv-history-actions">
            <button
              type="button"
              onClick={() => navigate('/insights')}
              className="cv-history-action-btn text-xs sm:text-sm font-medium text-white/90 hover:text-white bg-white/[0.08] hover:bg-white/[0.14] rounded-xl border border-white/10 transition-colors cursor-pointer"
            >
              <FiTrendingUp size={16} className="text-cv-red flex-shrink-0" />
              <span className="leading-none">Insights</span>
            </button>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmOpen(true)}
                className="cv-history-action-btn text-xs sm:text-sm font-medium text-red-400 hover:text-red-300 transition-colors bg-red-500/10 hover:bg-red-500/20 rounded-xl border border-red-500/20 cursor-pointer"
              >
                <FiTrash2 size={16} className="flex-shrink-0" />
                <span className="leading-none">Clear History</span>
              </button>
            )}
          </div>
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="cv-movie-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="cv-movie-card animate-pulse">
                <div className="cv-movie-card-poster rounded-[14px] bg-cv-card border border-white/5" />
                <div className="cv-movie-card-info">
                  <div className="h-4 bg-cv-card rounded w-3/4" />
                  <div className="h-3.5 bg-cv-card rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">🍿</div>
            <h2 className="text-lg sm:text-xl font-semibold mb-2">No watch history yet</h2>
            <p className="text-white/40 text-xs sm:text-sm mb-6">
              Movies and TV shows you watch will appear here
            </p>
            <button onClick={() => navigate('/home')} className="btn-primary">
              Browse Content
            </button>
          </div>
        ) : (
          <div className="cv-movie-grid">
            {items.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
                className="cv-movie-card relative group cursor-pointer"
              >
                <div
                  className="cv-movie-card-poster rounded-[14px] overflow-hidden bg-cv-card border border-white/5 shadow-md group-hover:shadow-2xl group-hover:border-white/15 transition-shadow duration-300 relative"
                  onClick={() => navigate(`/${item.mediaType}/${item.movieId}`)}
                >
                  <img
                    src={getPosterUrl(item.poster_path)}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image';
                    }}
                  />

                  {/* Progress bar if present */}
                  {item.progress !== undefined && item.progress > 0 && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/60 z-10">
                      <div
                        className="h-full bg-cv-red"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  )}

                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 z-20">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/watch/${item.mediaType}/${item.movieId}`);
                      }}
                      className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-cv-red transition-colors"
                      aria-label="Play"
                    >
                      <FiPlay size={15} fill="currentColor" className="text-black ml-0.5" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPendingRemove(item);
                      }}
                      className="w-9 h-9 bg-cv-red/80 rounded-full flex items-center justify-center hover:bg-cv-red transition-colors cursor-pointer"
                      aria-label="Remove"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Info below card */}
                <div className="cv-movie-card-info">
                  <p className="cv-movie-card-title">{item.title}</p>
                  <div className="cv-movie-card-meta">
                    <span className="text-[13px] sm:text-[14px] text-cv-muted font-normal truncate">{formatDate(item.watchedAt as string)}</span>
                    <span className={`cv-movie-card-badge ${item.mediaType === 'tv' ? 'bg-blue-500/20 text-blue-400' : 'bg-cv-red/20 text-cv-red'}`}>
                      {item.mediaType === 'tv' ? 'TV' : 'Movie'}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Remove Single Item Confirmation Modal */}
      <ConfirmModal
        isOpen={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (pendingRemove) {
            handleRemoveItem(pendingRemove);
          }
        }}
        title="Remove from Watch History"
        message={`Are you sure you want to remove "${pendingRemove?.title}" from your watch history?`}
        confirmText="Remove"
        isDestructive
      />

      {/* Clear All Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleClearAll}
        title="Clear Watch History"
        message={`Are you sure you want to clear the entire watch history for the "${activeProfile?.name || 'active'}" profile? This action cannot be undone.`}
        confirmText="Clear History"
        isDestructive
      />
    </MainLayout>
  );
};

export default WatchHistoryPage;
