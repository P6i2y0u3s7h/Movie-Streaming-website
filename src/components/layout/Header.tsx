import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSearch, FiX, FiBell, FiChevronDown, FiLogOut,
  FiUser, FiSettings, FiBookmark, FiClock, FiMenu, FiHome,
} from 'react-icons/fi';
import { useAuth } from '../../contexts/AuthContext';
import { logout } from '../../firebase/auth';
import toast from 'react-hot-toast';

const NAV_LINKS = [
  { label: 'Home', path: '/home' },
  { label: 'Movies', path: '/movies' },
  { label: 'TV Shows', path: '/tv' },
  { label: 'My List', path: '/my-list' },
];

const Header: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchRef = useRef<HTMLInputElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Solid background once user scrolls past 10px
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    // Check immediately in case page loads already scrolled
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-focus search input when expanded
  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  // Close profile dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setSearchQuery('');
  }, [location.pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
      setSearchQuery('');
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
      toast.success('Signed out successfully');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  // On non-hero pages (everything except home, movies, tv) we always want solid bg
  // so the header text is always readable. For hero pages transparent-on-top looks great.
  const heroPages = ['/home', '/movies', '/tv'];
  const isHeroPage = heroPages.some(p => location.pathname === p);
  const isSolid = scrolled || !isHeroPage;

  return (
    <>
      {/* ── Fixed Header ── */}
      <header
        className={`navbar-fixed ${isSolid ? 'navbar-solid' : 'navbar-transparent'}`}
      >
        {/* Inner row: logo | nav | right-side icons */}
        <div className="cv-container w-full flex items-center justify-between gap-4">

          {/* ── Brand Logo ── */}
          <Link
            to={currentUser ? '/home' : '/'}
            className="flex items-center gap-2 flex-shrink-0 transition-transform duration-300 hover:scale-105"
            aria-label="CineVault home"
          >
            <div className="w-9 h-9 bg-cv-red rounded-lg flex items-center justify-center shadow-[0_0_14px_rgba(229,9,20,0.5)]">
              <span className="text-white font-black text-lg leading-none">C</span>
            </div>
            <span className="font-inter font-black text-xl tracking-wide hidden sm:block">
              Cine<span className="text-cv-red">Vault</span>
            </span>
          </Link>

          {/* ── Desktop Nav Links (authenticated only) ── */}
          {currentUser && (
            <nav className="hidden md:flex items-center gap-8 lg:gap-10">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `relative px-3 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
                      isActive
                        ? 'text-white'
                        : 'text-white/60 hover:text-white hover:bg-white/8'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <span className="relative flex flex-col items-center">
                      {link.label}
                      {isActive && (
                        <motion.span
                          layoutId="activeNavIndicator"
                          className="absolute -bottom-1.5 left-0 right-0 h-[3px] bg-cv-red rounded-full shadow-[0_2px_8px_rgba(229,9,20,0.6)]"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          )}

          {/* ── Right Side: Search / Bell / Profile / Mobile Toggle ── */}
          <div className="flex items-center gap-1 ml-auto">

            {/* Inline Search Expand */}
            <AnimatePresence>
              {searchOpen ? (
                <motion.form
                  key="search-form"
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: '220px', opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  onSubmit={handleSearch}
                  className="flex items-center glass rounded-lg overflow-hidden"
                >
                  <FiSearch className="ml-3 text-white/50 flex-shrink-0" size={16} />
                  <input
                    ref={searchRef}
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setSearchOpen(false);
                        setSearchQuery('');
                      }
                    }}
                    className="bg-transparent text-white text-sm px-3 py-2 outline-none w-full placeholder-white/40"
                    aria-label="Search CineVault"
                  />
                  <button
                    type="button"
                    onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                    className="p-2 text-white/50 hover:text-white transition-colors"
                    aria-label="Close search"
                  >
                    <FiX size={14} />
                  </button>
                </motion.form>
              ) : (
                <motion.button
                  key="search-icon"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onClick={() => currentUser ? setSearchOpen(true) : navigate('/search')}
                  className="p-2 text-white/70 hover:text-white hover:scale-110 active:scale-95 rounded-lg hover:bg-white/10 transition-all duration-200"
                  aria-label="Open search"
                >
                  <FiSearch size={20} />
                </motion.button>
              )}
            </AnimatePresence>

            {currentUser ? (
              <>
                {/* Notification Bell */}
                <button
                  className="p-2 text-white/70 hover:text-white hover:scale-110 active:scale-95 rounded-lg hover:bg-white/10 transition-all duration-200 relative hidden sm:flex"
                  aria-label="Notifications"
                >
                  <FiBell size={20} />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cv-red rounded-full shadow-[0_0_6px_rgba(229,9,20,0.8)]" />
                </button>

                {/* Profile Dropdown */}
                <div ref={profileRef} className="relative">
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-white/10 transition-all duration-200"
                    aria-label="Profile menu"
                    aria-expanded={profileOpen}
                  >
                    <img
                      src={userProfile?.avatar || currentUser.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser.email || 'User')}`}
                      alt="User avatar"
                      className="w-8 h-8 rounded-full object-cover border border-white/20"
                    />
                    <FiChevronDown
                      size={14}
                      className={`text-white/60 transition-transform duration-300 hidden sm:block ${profileOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.15 }}
                        className="absolute right-0 top-12 w-52 glass-dark rounded-xl overflow-hidden shadow-2xl border border-white/10"
                        role="menu"
                      >
                        {/* User info */}
                        <div className="p-4 border-b border-white/10">
                          <p className="font-semibold text-sm truncate">
                            {userProfile?.name || currentUser.displayName || 'User'}
                          </p>
                          <p className="text-white/50 text-xs truncate">{currentUser.email}</p>
                        </div>

                        {/* Menu items */}
                        <div className="p-2">
                          {[
                            { icon: FiUser, label: 'Profile', path: '/profile' },
                            { icon: FiBookmark, label: 'My List', path: '/my-list' },
                            { icon: FiClock, label: 'Watch History', path: '/history' },
                            { icon: FiSettings, label: 'Settings', path: '/settings' },
                          ].map(({ icon: Icon, label, path }) => (
                            <Link
                              key={path}
                              to={path}
                              onClick={() => setProfileOpen(false)}
                              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-white/80 hover:text-white hover:bg-white/10 transition-all"
                              role="menuitem"
                            >
                              <Icon size={15} />
                              {label}
                            </Link>
                          ))}
                          <button
                            onClick={handleLogout}
                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all mt-1"
                            role="menuitem"
                          >
                            <FiLogOut size={15} />
                            Sign Out
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Mobile Hamburger */}
                <button
                  onClick={() => setMobileOpen(!mobileOpen)}
                  className="md:hidden p-2 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-all duration-200"
                  aria-label="Open navigation menu"
                  aria-expanded={mobileOpen}
                >
                  <FiMenu size={22} />
                </button>
              </>
            ) : (
              /* Guest CTA buttons */
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="text-sm text-white/80 hover:text-white px-4 py-2 rounded-lg hover:bg-white/10 transition-all"
                >
                  Sign In
                </Link>
                <Link to="/signup" className="btn-primary text-sm !px-4 !py-2">
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Mobile Slide-Down Menu ── */}
      <AnimatePresence>
        {mobileOpen && currentUser && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="fixed top-[var(--header-height)] left-0 right-0 z-40 glass-dark border-t border-white/10 md:hidden overflow-hidden"
          >
            <nav className="p-4 flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'text-white bg-cv-red/20 border border-cv-red/30'
                        : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <NavLink
                to="/search"
                className={({ isActive }) =>
                  `px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'text-white bg-cv-red/20 border border-cv-red/30'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                Search
              </NavLink>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;
