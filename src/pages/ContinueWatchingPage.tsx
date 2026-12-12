import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlay, FiTrash2, FiClock } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useAuth } from '../contexts/AuthContext';
import { useProfile } from '../contexts/ProfileContext';
import { getContinueWatching, removeFromContinueWatching } from '../services/watchHistoryService';
import { getBackdropUrl } from '../services/tmdb';
import type { ContinueWatchingItem } from '../types';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/common/ConfirmModal';

const ContinueWatchingPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { activeProfile } = useProfile();
  const navigate = useNavigate();
  const [items, setItems] = useState<ContinueWatchingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingRemove, setPendingRemove] = useState<ContinueWatchingItem | null>(null);

  const fetchItems = useCallback(async () => {
    if (!currentUser || !activeProfile) {
      setItems([]);
      setLoading(false);
      return;
    }
    try {
      const data = await getContinueWatching(currentUser.uid, activeProfile.profileId);
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [currentUser, activeProfile]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleRemove = async (movieId: number, mediaType: string) => {
    if (!currentUser || !activeProfile) return;
    try {
      await removeFromContinueWatching(currentUser.uid, activeProfile.profileId, movieId, mediaType);
      setItems(prev => prev.filter(item => !(item.movieId === movieId && item.mediaType === mediaType)));
      toast.success('Removed from Continue Watching');
    } catch {
      toast.error('Failed to remove item');
    }
  };

  return (
    <MainLayout>
      <div className="cv-container page-content-padding pb-16">
        <div className="page-heading-row flex items-center gap-2.5 sm:gap-3">
          <FiClock size={24} className="text-cv-red" />
          <h1 className="font-inter font-black text-xl sm:text-2xl md:text-3xl">Continue Watching</h1>
          <span className="text-white/40 text-xs sm:text-sm ml-1">({items.length} items)</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-backdrop bg-cv-card rounded-lg animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">📺</div>
            <h2 className="text-lg sm:text-xl font-semibold mb-2">No videos to resume</h2>
            <p className="text-white/40 text-xs sm:text-sm mb-6">When you stop watching any video halfway, it will appear here</p>
            <button onClick={() => navigate('/home')} className="btn-primary">Start Streaming</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {items.map((item, i) => {
              const progressPercent = item.duration > 0 ? (item.currentTime / item.duration) * 100 : 0;
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="bg-cv-surface rounded-xl overflow-hidden group border border-white/5 hover:border-white/10 transition-all flex flex-col justify-between"
                >
                  <div
                    className="aspect-backdrop relative overflow-hidden cursor-pointer"
                    onClick={() => navigate(`/watch/${item.mediaType}/${item.movieId}`)}
                  >
                    <img
                      src={getBackdropUrl(item.backdrop_path, 'w500')}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/1280x720/1A1A2E/E50914?text=No+Image'; }}
                    />
                    {/* Hover Overlay */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                      <button
                        onClick={(e) => { e.stopPropagation(); navigate(`/watch/${item.mediaType}/${item.movieId}`); }}
                        className="w-12 h-12 bg-white rounded-full flex items-center justify-center hover:bg-cv-red hover:text-white text-black transition-colors"
                      >
                        <FiPlay size={20} fill="currentColor" className="ml-0.5" />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); setPendingRemove(item); }}
                        className="w-10 h-10 bg-cv-red/80 rounded-full flex items-center justify-center hover:bg-cv-red text-white transition-colors cursor-pointer"
                      >
                        <FiTrash2 size={16} />
                      </button>
                    </div>

                    {/* Progress Bar */}
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
                      <div className="h-full bg-cv-red" style={{ width: `${progressPercent}%` }} />
                    </div>
                  </div>

                  <div className="p-4">
                    <h3 className="font-semibold text-base truncate">{item.title}</h3>
                    <div className="flex items-center justify-between text-xs text-white/50 mt-2">
                      <span className="capitalize">{item.mediaType}</span>
                      <span>
                        {Math.floor((item.duration - item.currentTime) / 60)}m left
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (pendingRemove) {
            handleRemove(pendingRemove.movieId, pendingRemove.mediaType);
          }
        }}
        title="Remove Item"
        message={`Are you sure you want to remove "${pendingRemove?.title}" from Continue Watching?`}
        confirmText="Remove"
        isDestructive
      />
    </MainLayout>
  );
};

export default ContinueWatchingPage;
