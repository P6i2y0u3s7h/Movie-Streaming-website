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
  const [dropdownRightOffset, setDropdownRightOffset] = useState<number>(0);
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

  // Close dropdown on click outside or Escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Keep desktop/tablet dropdown inside viewport bounds
  useEffect(() => {
    if (!isOpen || !dropdownRef.current) return;

    const updatePosition = () => {
      if (!dropdownRef.current || window.innerWidth < 640) {
        setDropdownRightOffset(0);
        return;
      }
      const rect = dropdownRef.current.getBoundingClientRect();
      const panelWidth = Math.min(window.innerWidth >= 768 ? 420 : 400, window.innerWidth - 24);
      const leftEdge = rect.right - panelWidth;
      if (leftEdge < 12) {
        setDropdownRightOffset(leftEdge - 12);
      } else {
        setDropdownRightOffset(0);
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [isOpen]);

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
          <span className="cv-notif-badge text-[#ff6b72] bg-cv-red/15 border border-cv-red/30">
            <FiFilm size={11} className="flex-shrink-0" />
            {tag}
          </span>
        );
      case 'tv':
        return (
          <span className="cv-notif-badge text-sky-400 bg-sky-500/15 border border-sky-500/30">
            <FiTv size={11} className="flex-shrink-0" />
            {tag}
          </span>
        );
      case 'trending':
        return (
          <span className="cv-notif-badge text-cv-gold bg-cv-gold/15 border border-cv-gold/30">
            <FiTrendingUp size={11} className="flex-shrink-0" />
            {tag}
          </span>
        );
      case 'upcoming':
        return (
          <span className="cv-notif-badge text-emerald-400 bg-emerald-500/15 border border-emerald-500/30">
            <FiCalendar size={11} className="flex-shrink-0" />
            {tag}
          </span>
        );
      default:
        return (
          <span className="cv-notif-badge text-white/75 bg-white/10 border border-white/15">
            {tag}
          </span>
        );
    }
  };

  const updateCountLabel = `${notifications.length} ${notifications.length === 1 ? 'update' : 'updates'}`;

  return (
    <div ref={dropdownRef} className="relative flex items-center">
      {/* 🔔 Notification Bell Button */}
      <button
        type="button"
        onClick={handleToggle}
        className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/[0.08] transition-all duration-200 relative cursor-pointer flex-shrink-0"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <FiBell size={20} strokeWidth={2} />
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
              className="fixed inset-0 z-40 sm:hidden bg-black/50 backdrop-blur-[2px]"
              onClick={() => setIsOpen(false)}
            />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              style={dropdownRightOffset !== 0 ? { right: `${dropdownRightOffset}px` } : undefined}
              className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[calc(var(--header-height,60px)+8px)] sm:top-[calc(100%+12px)] w-auto sm:w-[400px] md:w-[420px] max-w-[420px] sm:max-w-[calc(100vw-24px)] mx-auto sm:mx-0 flex flex-col max-h-[calc(100dvh-var(--header-height,60px)-20px)] bg-[#111116]/95 backdrop-blur-2xl rounded-[20px] overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.88),0_0_0_1px_rgba(255,255,255,0.04)] border border-white/[0.12] z-50"
              role="menu"
              aria-label="Movie Notifications"
            >
              {/* Fixed Header */}
              <div className="cv-notif-header flex-shrink-0 bg-white/[0.025] border-b border-white/[0.08]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-cv-red/15 border border-cv-red/30 flex items-center justify-center text-cv-red shadow-[0_0_14px_rgba(229,9,20,0.22)] flex-shrink-0">
                    <FiBell size={15} strokeWidth={2.2} />
                  </div>
                  <h3 className="font-inter font-bold text-[15px] sm:text-base text-white tracking-tight truncate">
                    Movie Notifications
                  </h3>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="cv-notif-count text-[11px] sm:text-xs font-semibold text-white/80 bg-white/[0.06] rounded-full border border-white/[0.1] whitespace-nowrap">
                    {updateCountLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="w-7 h-7 rounded-full flex sm:hidden items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors duration-200 cursor-pointer"
                    aria-label="Close notifications"
                  >
                    <FiX size={15} />
                  </button>
                </div>
              </div>

              {/* Scrollable Notification List Body */}
              <div className="flex-1 min-h-0 max-h-[min(56vh,380px)] overflow-y-auto overflow-x-hidden divide-y divide-white/[0.07] cv-notification-scrollbar">
                {loading ? (
                  <div className="cv-notif-skeleton-list">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="flex items-center gap-3.5 animate-pulse">
                        <div className="cv-notif-poster rounded-xl bg-white/[0.06]" />
                        <div className="cv-notif-content">
                          <div className="cv-notif-meta">
                            <div className="h-4 bg-white/10 rounded-full w-24" />
                            <div className="h-3 bg-white/[0.06] rounded w-10" />
                          </div>
                          <div className="h-4 bg-white/10 rounded w-3/4" />
                          <div className="h-3 bg-white/[0.06] rounded w-5/6" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="cv-notif-empty">
                    <div className="cv-notif-empty-icon rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white/50">
                      <FiFilm size={20} />
                    </div>
                    <p className="text-sm font-semibold text-white">No new notifications</p>
                    <p className="text-xs text-white/50 mt-1">Check back later for new releases and updates</p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      role="menuitem"
                      onClick={() => handleSelectNotification(item)}
                      className="cv-notif-item hover:bg-white/[0.06] active:bg-white/[0.09] transition-colors duration-200 cursor-pointer group focus-visible:outline-none focus-visible:bg-white/[0.08]"
                    >
                      {/* Movie Poster */}
                      <div className="cv-notif-poster rounded-[10px] overflow-hidden bg-cv-card border border-white/[0.12] shadow-[0_4px_12px_rgba(0,0,0,0.45)] group-hover:border-cv-red/45 transition-colors duration-200">
                        <img
                          src={getPosterUrl(item.poster_path, 'w185')}
                          alt={item.title}
                          decoding="async"
                          className="w-full h-full object-cover block transition-transform duration-300 ease-out group-hover:scale-105"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>

                      {/* Notification Content */}
                      <div className="cv-notif-content">
                        <div className="cv-notif-meta">
                          {getTagBadge(item.tag, item.tagType)}
                          <span className="text-[11px] font-medium text-white/45 whitespace-nowrap flex-shrink-0">
                            {item.time}
                          </span>
                        </div>
                        <h4 className="font-inter font-bold text-[13.5px] sm:text-[14.5px] text-white group-hover:text-cv-red transition-colors duration-200 truncate leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-[11.5px] sm:text-xs text-white/60 group-hover:text-white/75 transition-colors duration-200 line-clamp-1 leading-snug">
                          {item.message}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>

              {/* Fixed Footer / Quick Action */}
              <div className="cv-notif-footer flex-shrink-0 bg-white/[0.02] border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/movies');
                  }}
                  className="cv-notif-footer-btn rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-bold text-cv-red hover:text-red-400 hover:bg-cv-red/10 active:bg-cv-red/15 transition-all duration-200 cursor-pointer group/cta"
                >
                  <span>Browse All New Releases</span>
                  <span
                    className="inline-block transition-transform duration-200 group-hover/cta:translate-x-1"
                    aria-hidden="true"
                  >
                    →
                  </span>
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
