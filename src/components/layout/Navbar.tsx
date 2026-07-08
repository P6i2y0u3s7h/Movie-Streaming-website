import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiSearch, FiX, FiBell, FiChevronDown, FiLogOut,
  FiUser, FiSettings, FiBookmark, FiClock, FiMenu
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

const Navbar: React.FC = () => {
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

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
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

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? 'navbar-solid' : 'navbar-transparent'
      }`}
    >
      <div className="max-w-screen-2xl mx-auto px-4 md:px-8 h-[78px] flex items-center justify-between gap-4">
        {/* Logo */}
        <Link to={currentUser ? '/home' : '/'} className="flex items-center gap-2 flex-shrink-0 transition-transform duration-300 hover:scale-105">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-cv-red rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(229,9,20,0.5)]">
              <span className="text-white font-black text-xl">C</span>
            </div>
            <span className="font-inter font-black text-2xl tracking-wide hidden sm:block">
              Cine<span className="text-cv-red">Vault</span>
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        {currentUser && (
          <nav className="hidden md:flex items-center gap-5">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `relative px-3 py-2 text-sm font-semibold transition-colors duration-300 ${
                    isActive ? 'text-white' : 'text-white/60 hover:text-white'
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

        {/* Right Side */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Search */}
          <AnimatePresence>
            {searchOpen ? (
              <motion.form
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: '220px', opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                onSubmit={handleSearch}
                className="flex items-center glass rounded-lg overflow-hidden"
              >
                <FiSearch className="ml-3 text-white/50 flex-shrink-0" />
                <input
                  ref={searchRef}
                  type="text"
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-transparent text-white text-sm px-3 py-2 outline-none w-full placeholder-white/40"
                />
                <button
                  type="button"
                  onClick={() => { setSearchOpen(false); setSearchQuery(''); }}
                  className="p-2 text-white/50 hover:text-white"
                >
                  <FiX size={14} />
                </button>
              </motion.form>
            ) : (
              <motion.button
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => currentUser ? setSearchOpen(true) : navigate('/search')}
                className="p-2 text-white/70 hover:text-white hover:scale-110 active:scale-95 rounded-lg hover:bg-white/10 transition-all duration-200"
                aria-label="Search"
              >
                <FiSearch size={22} />
              </motion.button>
            )}
          </AnimatePresence>

          {currentUser ? (
            <>
              {/* Notifications */}
              <button className="p-2 text-white/70 hover:text-white hover:scale-110 active:scale-95 rounded-lg hover:bg-white/10 transition-all duration-200 relative hidden sm:flex">
                <FiBell size={22} />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-cv-red rounded-full shadow-[0_0_6px_rgba(229,9,20,0.8)]" />
              </button>

              {/* Profile Dropdown */}
              <div ref={profileRef} className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 p-1 rounded-lg hover:bg-white/10 transition-all duration-200"
                  aria-label="Profile menu"
                >
                  <img
                    src={userProfile?.avatar || currentUser.photoURL || 'https://api.dicebear.com/7.x/initials/svg?seed=User'}
                    alt="Avatar"
                    className="w-8 h-8 rounded-full object-cover border border-white/20 hover:scale-105 transition-transform"
                  />
                  <FiChevronDown
                    size={16}
                    className={`text-white/70 transition-transform duration-300 hidden sm:block ${profileOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-12 w-52 glass-dark rounded-xl overflow-hidden shadow-2xl"
                    >
                      <div className="p-4 border-b border-white/10">
                        <p className="font-semibold text-sm truncate">{userProfile?.name || currentUser.displayName}</p>
                        <p className="text-white/50 text-xs truncate">{currentUser.email}</p>
                      </div>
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
                          >
                            <Icon size={15} />
                            {label}
                          </Link>
                        ))}
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all mt-1"
                        >
                          <FiLogOut size={15} />
                          Sign Out
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Mobile Menu Toggle */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="md:hidden p-2 text-white/70 hover:text-white hover:scale-110 active:scale-95 rounded-lg hover:bg-white/10 transition-all duration-200"
              >
                <FiMenu size={24} />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="text-sm text-white/80 hover:text-white px-4 py-2 rounded-lg hover:bg-white/10 transition-all">
                Sign In
              </Link>
              <Link to="/signup" className="btn-primary text-sm !px-4 !py-2">
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Nav Menu */}
      <AnimatePresence>
        {mobileOpen && currentUser && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass-dark border-t border-white/10"
          >
            <nav className="p-4 flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    `px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                      isActive ? 'text-white bg-cv-red/20 text-cv-red' : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
              <NavLink to="/search" className="px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:text-white hover:bg-white/5 transition-all">
                Search
              </NavLink>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Navbar;
