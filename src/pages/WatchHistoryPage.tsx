import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiClock, FiTrash2, FiPlay, FiChevronRight } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { getWatchHistory, clearWatchHistory } from '../firebase/firestore';
import { getBackdropUrl } from '../services/tmdb';
import type { WatchHistoryItem } from '../types';
import { formatDate } from '../utils';
import toast from 'react-hot-toast';

import ConfirmModal from '../components/common/ConfirmModal';

const WatchHistoryPage: React.FC = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fetchHistory = async () => {
    if (!currentUser) return;
    try {
      const data = await getWatchHistory(currentUser.uid);
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [currentUser]);

  const executeClearAll = async () => {
    if (!currentUser) return;
    try {
      await clearWatchHistory(currentUser.uid);
      setItems([]);
      toast.success('Watch history cleared');
    } catch {
      toast.error('Failed to clear watch history');
    }
  };

  return (
    <MainLayout>
      <div className="cv-container pt-24 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <FiClock size={28} className="text-cv-red" />
            <h1 className="font-inter font-black text-2xl md:text-3xl">Watch History</h1>
            <span className="text-white/40 text-sm ml-2">({items.length} titles watched)</span>
          </div>
          {items.length > 0 && (
            <button
              onClick={() => setConfirmOpen(true)}
              className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20 cursor-pointer"
            >
              <FiTrash2 size={16} />
              Clear History
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 bg-cv-card rounded-xl animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-6">🍿</div>
            <h2 className="text-xl font-semibold mb-2">No history found</h2>
            <p className="text-white/40 text-sm mb-8">Titles you watch will be saved here so you can revisit them</p>
            <button onClick={() => navigate('/home')} className="btn-primary inline-flex">Browse Content</button>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass rounded-xl overflow-hidden flex gap-4 p-4 hover:border-white/20 transition-all items-center cursor-pointer group"
                onClick={() => navigate(`/${item.mediaType}/${item.movieId}`)}
              >
                <div className="w-24 sm:w-36 aspect-backdrop rounded-lg overflow-hidden flex-shrink-0 relative">
                  <img
                    src={getBackdropUrl(item.backdrop_path, 'w300')}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x168/1A1A2E/E50914?text=No+Image'; }}
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <FiPlay size={20} className="text-white" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base sm:text-lg truncate group-hover:text-cv-red transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-white/50 capitalize mt-1">{item.mediaType}</p>
                  <p className="text-xs text-white/40 mt-2 flex items-center gap-1">
                    <FiClock size={12} />
                    Watched on {formatDate(item.watchedAt as string)}
                  </p>
                </div>

                <FiChevronRight size={20} className="text-white/30 group-hover:text-white transition-colors ml-auto flex-shrink-0" />
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeClearAll}
        title="Clear Watch History"
        message="Are you sure you want to clear your entire watch history? This action cannot be undone."
        confirmText="Clear History"
        isDestructive
      />
    </MainLayout>
  );
};

export default WatchHistoryPage;
