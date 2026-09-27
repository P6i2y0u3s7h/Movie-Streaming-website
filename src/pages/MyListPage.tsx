import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiBookmark, FiTrash2, FiPlay } from 'react-icons/fi';
import MainLayout from '../layouts/MainLayout';
import { useFavorites } from '../contexts/FavoritesContext';

import { getPosterUrl } from '../services/tmdb';
import { formatYear } from '../utils';
import type { FavoriteItem } from '../types';
import ConfirmModal from '../components/common/ConfirmModal';

const MyListPage: React.FC = () => {
  const { favorites, toggleFavorite } = useFavorites();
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
      <div className="cv-container page-content-padding pb-16">
        <div className="page-heading-row flex items-center gap-2.5 sm:gap-3">
          <FiBookmark size={24} className="text-cv-red" />
          <h1 className="font-inter font-black text-xl sm:text-2xl md:text-3xl">My List</h1>
          <span className="text-white/40 text-xs sm:text-sm ml-1">({favorites.length} items)</span>
        </div>

        {favorites.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">📌</div>
            <h2 className="text-lg sm:text-xl font-semibold mb-2">Your list is empty</h2>
            <p className="text-white/40 text-xs sm:text-sm mb-6">Add movies and shows by clicking the + button on any card</p>
            <button onClick={() => navigate('/home')} className="btn-primary">Browse Content</button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-4 sm:gap-5 md:gap-6">
            {favorites.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
                className="relative group cursor-pointer w-[160px] xs:w-[170px] sm:w-[195px] md:w-[210px] lg:w-[225px] xl:w-[230px] flex-shrink-0"
              >
                <div
                  className="w-full rounded-[14px] overflow-hidden bg-cv-card border border-white/5 shadow-md group-hover:shadow-2xl group-hover:border-white/15 transition-shadow duration-300 relative"
                  style={{ aspectRatio: '2/3' }}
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
                      className="w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-cv-red transition-colors"
                      aria-label="Play"
                    >
                      <FiPlay size={15} fill="currentColor" className="text-black ml-0.5" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setPendingRemove(item); }}
                      className="w-9 h-9 bg-cv-red/80 rounded-full flex items-center justify-center hover:bg-cv-red transition-colors cursor-pointer"
                      aria-label="Remove"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Info below card */}
                <div className="mt-2 sm:mt-2.5 px-0.5">
                  <p className="text-[14px] sm:text-[16px] font-semibold text-white truncate leading-snug">{item.title}</p>
                  <div className="flex items-center gap-1.5 mt-1 sm:mt-1.5">
                    {item.release_date && <span className="text-[13px] sm:text-[14px] text-cv-muted font-normal">{formatYear(item.release_date)}</span>}
                    <span className={`text-[11px] sm:text-[12px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${item.mediaType === 'tv' ? 'bg-blue-500/20 text-blue-400' : 'bg-cv-red/20 text-cv-red'}`}>
                      {item.mediaType === 'tv' ? 'TV' : 'Movie'}
                    </span>
                  </div>
                </div>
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
