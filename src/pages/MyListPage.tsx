import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiBookmark, FiTrash2, FiPlay } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useFavorites } from '../contexts/FavoritesContext';
import { useAuth } from '../contexts/AuthContext';
import { getPosterUrl } from '../services/tmdb';
import { formatYear } from '../utils';
import type { FavoriteItem } from '../types';
import ConfirmModal from '../components/common/ConfirmModal';

const MyListPage: React.FC = () => {
  const { favorites, toggleFavorite } = useFavorites();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [pendingRemove, setPendingRemove] = useState<FavoriteItem | null>(null);

  const handleRemove = async (item: FavoriteItem) => {
    await toggleFavorite({
      movieId: item.movieId,
      mediaType: item.mediaType,
      title: item.title,
      poster_path: item.poster_path,
      backdrop_path: item.backdrop_path,
      vote_average: item.vote_average,
      release_date: item.release_date,
    });
  };

  return (
    <MainLayout>
      <div className="cv-container pt-24 pb-16">
        <div className="flex items-center gap-3 mb-8">
          <FiBookmark size={28} className="text-cv-red" />
          <h1 className="font-inter font-black text-2xl md:text-3xl">My List</h1>
          <span className="text-white/40 text-sm ml-2">({favorites.length} items)</span>
        </div>

        {favorites.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-6">📌</div>
            <h2 className="text-xl font-semibold mb-2">Your list is empty</h2>
            <p className="text-white/40 text-sm mb-8">Add movies and shows by clicking the + button on any card</p>
            <button onClick={() => navigate('/home')} className="btn-primary">Browse Content</button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {favorites.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                className="relative group cursor-pointer"
              >
                <div
                  className="aspect-poster rounded-lg overflow-hidden bg-cv-card"
                  onClick={() => navigate(`/${item.mediaType}/${item.movieId}`)}
                >
                  <img
                    src={getPosterUrl(item.poster_path)}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => { (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x450/1A1A2E/E50914?text=No+Image'; }}
                  />
                  {/* Hover overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(`/watch/${item.mediaType}/${item.movieId}`); }}
                      className="w-10 h-10 bg-white rounded-full flex items-center justify-center hover:bg-cv-red transition-colors"
                    >
                      <FiPlay size={16} fill="currentColor" className="text-black ml-0.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setPendingRemove(item); }}
                      className="w-10 h-10 bg-cv-red/80 rounded-full flex items-center justify-center hover:bg-cv-red transition-colors cursor-pointer"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-sm font-medium truncate">{item.title}</p>
                <p className="text-xs text-white/40">{formatYear(item.release_date)}</p>
              </motion.div>
            ))}
          </div>
        )}
      </div>
      <ConfirmModal
        isOpen={pendingRemove !== null}
        onClose={() => setPendingRemove(null)}
        onConfirm={() => {
          if (pendingRemove) {
            handleRemove(pendingRemove);
          }
        }}
        title="Remove from My List"
        message={`Are you sure you want to remove "${pendingRemove?.title}" from your list?`}
        confirmText="Remove"
        isDestructive
      />
    </MainLayout>
  );
};

export default MyListPage;
