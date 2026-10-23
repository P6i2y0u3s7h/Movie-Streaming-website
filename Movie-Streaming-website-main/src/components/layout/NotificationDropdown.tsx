import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiBell, FiFilm, FiTv, FiTrendingUp, FiCalendar, FiX } from 'react-icons/fi';
import { getNowPlayingMovies, getUpcomingMovies, getTrending, getPosterUrl } from '../../services/tmdb';
import type { Movie } from '../../types';

interface NotificationItem {
  id: string;
  movieId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  tag: string;
  tagType: 'new' | 'trending' | 'upcoming' | 'tv';
  message: string;
  time: string;
}

const NotificationDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Fetch latest updates once on mount
  useEffect(() => {
    let isMounted = true;

    const fetchNotifications = async () => {
      setLoading(true);
      try {
        const [nowPlayingRes, trendingRes, upcomingRes] = await Promise.all([
          getNowPlayingMovies(1).catch(() => ({ results: [] })),
          getTrending('all', 'day').catch(() => ({ results: [] })),
          getUpcomingMovies(1).catch(() => ({ results: [] })),
        ]);

        if (!isMounted) return;

        const items: NotificationItem[] = [];

        // 1. Now Playing / New Movies
        const nowPlaying = (nowPlayingRes.results || []).slice(0, 3);
        nowPlaying.forEach((m: Movie) => {
          items.push({
            id: `now-${m.id}`,
            movieId: m.id,
            mediaType: 'movie',
            title: m.title || m.name || 'New Release',
            poster_path: m.poster_path,
            tag: 'New Release',
            tagType: 'new',
            message: 'Now streaming on CineVault in Ultra HD',
            time: 'Just now',
          });
        });

        // 2. Trending today
        const trending = (trendingRes.results || []).slice(0, 3);
        trending.forEach((m: Movie) => {
          if (!items.some(it => it.movieId === m.id)) {
            const isTv = m.media_type === 'tv';
            items.push({
              id: `trend-${m.id}`,
              movieId: m.id,
              mediaType: isTv ? 'tv' : 'movie',
              title: m.title || m.name || 'Trending Hit',
              poster_path: m.poster_path,
              tag: isTv ? 'Trending TV Show' : 'Trending Movie',
              tagType: isTv ? 'tv' : 'trending',
              message: isTv ? 'New episodes trending at #1 today' : 'Most watched title across CineVault today',
              time: '2h ago',
            });
          }
        });

        // 3. Upcoming
        const upcoming = (upcomingRes.results || []).slice(0, 2);
        upcoming.forEach((m: Movie) => {
          if (!items.some(it => it.movieId === m.id)) {
            items.push({
              id: `up-${m.id}`,
              movieId: m.id,
              mediaType: 'movie',
              title: m.title || m.name || 'Coming Soon',
              poster_path: m.poster_path,
              tag: 'Coming Soon',
              tagType: 'upcoming',
              message: 'Added to CineVault upcoming release radar',
              time: '1d ago',
            });
          }
        });

        setNotifications(items.slice(0, 6));
      } catch (err) {
        console.error('Failed to load notifications:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchNotifications();

    return () => {
      isMounted = false;
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    setIsOpen(prev => !prev);
    if (!isOpen) {
      setHasUnread(false);
    }
  };

  const handleSelectNotification = (item: NotificationItem) => {
    setIsOpen(false);
    navigate(`/${item.mediaType}/${item.movieId}`);
  };

  const getTagBadge = (tag: string, tagType: NotificationItem['tagType']) => {
    switch (tagType) {
      case 'new':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400 bg-cv-red/15 px-2 py-0.5 rounded-full border border-cv-red/20">
            <FiFilm size={10} />
            {tag}
          </span>
        );
      case 'tv':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-400 bg-blue-500/15 px-2 py-0.5 rounded-full border border-blue-500/20">
            <FiTv size={10} />
            {tag}
          </span>
        );
      case 'trending':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-400/15 px-2 py-0.5 rounded-full border border-amber-400/20">
            <FiTrendingUp size={10} />
            {tag}
          </span>
        );
      case 'upcoming':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/20">
            <FiCalendar size={10} />
            {tag}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white/70 bg-white/10 px-2 py-0.5 rounded-full">
            {tag}
          </span>
        );
    }
  };

  return (
    <div ref={dropdownRef} className="relative flex items-center">
      {/* 🔔 Notification Bell Button */}
      <button
        onClick={handleToggle}
        className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/[0.08] transition-all duration-200 relative cursor-pointer flex-shrink-0"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <FiBell size={21} strokeWidth={2} />
        {hasUnread && (
          <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-cv-red rounded-full ring-2 ring-[#0A0A0F] shadow-[0_0_6px_rgba(229,9,20,0.9)] pointer-events-none" />
        )}
      </button>

      {/* ── Notification Dropdown / Modal ── */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Mobile Backdrop Click Shield */}
            <div
              className="fixed inset-0 z-40 sm:hidden bg-black/40 backdrop-blur-[2px]"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[calc(var(--header-height,66px)+8px)] sm:top-[calc(100%+10px)] w-auto sm:w-96 max-w-[420px] mx-auto sm:mx-0 bg-[#121218]/95 backdrop-blur-2xl rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.9)] border border-white/15 z-50 divide-y divide-white/10"
              role="menu"
            >
              {/* Header */}
              <div className="px-4 py-3 flex items-center justify-between bg-white/[0.03]">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-cv-red/15 border border-cv-red/25 flex items-center justify-center text-cv-red flex-shrink-0">
                    <FiBell size={14} />
                  </div>
                  <h3 className="font-inter font-bold text-sm text-white">Movie Notifications</h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-semibold text-white/50 bg-white/5 px-2 py-0.5 rounded-full border border-white/5">
                    {notifications.length} updates
                  </span>
                  <button
                    onClick={() => setIsOpen(false)}
                    className="w-6 h-6 rounded-full flex sm:hidden items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Close notifications"
                  >
                    <FiX size={15} />
                  </button>
                </div>
              </div>

              {/* Notification List Body */}
              <div className="max-h-[min(55vh,360px)] overflow-y-auto divide-y divide-white/5 custom-scrollbar">
                {loading ? (
                  <div className="p-4 space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex gap-3 animate-pulse">
                        <div className="w-11 h-15 rounded-lg bg-white/5 flex-shrink-0" />
                        <div className="flex-1 space-y-2 py-1">
                          <div className="h-3 bg-white/10 rounded w-1/3" />
                          <div className="h-3.5 bg-white/10 rounded w-3/4" />
                          <div className="h-2.5 bg-white/5 rounded w-1/2" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-10 px-4 text-center">
                    <div className="text-3xl mb-2">🎬</div>
                    <p className="text-sm font-semibold text-white">No new notifications</p>
                    <p className="text-xs text-white/40 mt-1">Check back later for new releases and updates</p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      onClick={() => handleSelectNotification(item)}
                      className="p-3 sm:p-3.5 flex items-start gap-3 hover:bg-white/[0.08] active:bg-white/[0.12] transition-all cursor-pointer group"
                    >
                      {/* Movie Thumbnail */}
                      <div className="w-11 h-[62px] sm:w-12 sm:h-16 rounded-lg overflow-hidden bg-cv-card flex-shrink-0 border border-white/10 shadow-sm group-hover:border-cv-red/40 group-hover:scale-105 transition-all">
                        <img
                          src={getPosterUrl(item.poster_path, 'w185')}
                          alt={item.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          {getTagBadge(item.tag, item.tagType)}
                          <span className="text-[10px] text-white/40 flex-shrink-0">{item.time}</span>
                        </div>
                        <h4 className="font-semibold text-xs sm:text-sm text-white group-hover:text-cv-red transition-colors truncate leading-tight">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-white/50 line-clamp-1 mt-0.5 leading-snug">
                          {item.message}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Footer / Quick Action */}
              <div className="p-2.5 bg-white/[0.02] text-center">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/movies');
                  }}
                  className="text-xs font-semibold text-cv-red hover:text-red-400 transition-colors py-1 px-3 rounded-lg hover:bg-cv-red/10 w-full cursor-pointer"
                >
                  Browse All New Releases →
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationDropdown;
