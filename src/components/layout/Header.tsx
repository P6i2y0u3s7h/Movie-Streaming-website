import React, { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiLogOut,
  FiMenu, FiUsers, FiTrendingUp, FiInfo
} from 'react-icons/fi';
import NotificationDropdown from './NotificationDropdown';
import NavbarSearch from './NavbarSearch';
import { useAuth } from '../../contexts/AuthContext';
import { useProfile } from '../../contexts/ProfileContext';
import { logout } from '../../firebase/auth';
import toast from 'react-hot-toast';

const NAV_LINKS = [
  { label: 'Home', path: '/home' },
  { label: 'Movies', path: '/movies' },
  { label: 'TV Shows', path: '/tv' },
  { label: 'My List', path: '/my-list' },
  { label: 'Watch History', path: '/watch-history' },
];

const Header: React.FC = () => {
  const [scrolled, setScrolled] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dropdownRightOffset, setDropdownRightOffset] = useState<number>(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser } = useAuth();
  const { activeProfile } = useProfile();
  const navigate = useNavigate();
  const location = useLocation();
  const profileRef = useRef<HTMLDivElement>(null);

  const displayName = activeProfile?.name || currentUser?.displayName || 'Piyush Kumar';
  const displayEmail = currentUser?.email || '2024370096.piyush@ug.sharda.ac.in';
  const displayAvatar =
    activeProfile?.avatar ||
    currentUser?.photoURL ||
    `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(displayName)}`;

  // Intelligently calculate dropdown right offset so it never overflows viewport
  useEffect(() => {
    if (!profileOpen || !profileRef.current) return;
    const updatePosition = () => {
      if (!profileRef.current) return;
      const rect = profileRef.current.getBoundingClientRect();
      const dropdownWidth = Math.min(330, window.innerWidth - 24);
      const leftEdge = rect.right - dropdownWidth;
      if (leftEdge < 12) {
        setDropdownRightOffset(leftEdge - 12);
      } else {
        setDropdownRightOffset(0);
      }
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [profileOpen]);

  // Solid background once user scrolls past 10px
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    // Check immediately in case page loads already scrolled
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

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
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      setProfileOpen(false);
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
        <div className="header-container w-full flex items-center justify-between gap-4">

          {/* ── Brand Logo ── */}
          <Link
            to={currentUser ? '/home' : '/'}
            className="flex items-center gap-2.5 flex-shrink-0 transition-transform duration-300 hover:scale-105"
            aria-label="CineVault home"
          >
            <div className="w-[42px] h-[42px] bg-cv-red rounded-xl flex items-center justify-center shadow-[0_0_14px_rgba(229,9,20,0.5)]">
              <span className="text-white font-black text-xl leading-none">C</span>
            </div>
            <span className="font-inter font-black text-xl tracking-wide hidden sm:block">
              Cine<span className="text-cv-red">Vault</span>
            </span>
          </Link>

          {/* ── Desktop Nav Links (authenticated only) ── */}
          {currentUser && (
            <nav className="hidden md:flex items-center gap-6 lg:gap-8">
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
          <div className="flex items-center gap-7 sm:gap-8 ml-auto">

            {/* ── Animated Expanding Navbar Search ── */}
            <NavbarSearch />

            {currentUser ? (
              <div className="flex items-center gap-6 sm:gap-7">
                {/* Notification Dropdown */}
                <NotificationDropdown />

                {/* Profile Switcher Dropdown */}
                <div ref={profileRef} className="relative flex items-center">
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="w-[50px] h-[50px] flex items-center justify-center rounded-[14px] transition-transform hover:scale-105 active:scale-95 duration-200 cursor-pointer select-none flex-shrink-0"
                    aria-label="Profile menu"
                    aria-expanded={profileOpen}
                  >
                    <img
                      src={displayAvatar}
                      alt={displayName}
                      className="w-[50px] h-[50px] rounded-[14px] object-cover bg-emerald-600 border border-white/10 shadow-sm"
                    />
                  </button>

                  <AnimatePresence>
                    {profileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        transition={{ duration: 0.16, ease: 'easeOut' }}
                        style={{
                          right: `${dropdownRightOffset}px`,
                        }}
                        className="absolute top-[calc(100%+10px)] w-[330px] max-w-[calc(100vw-24px)] bg-[#141418] border border-[#26262e] rounded-[18px] shadow-[0_16px_40px_rgba(0,0,0,0.65)] z-50 select-none overflow-hidden"
                        role="menu"
                      >
                        {/* Profile Header */}
                        <div className="p-4 flex items-center gap-3.5 border-b border-white/[0.08]">
                          <img
                            src={displayAvatar}
                            alt={displayName}
                            className="w-[50px] h-[50px] rounded-[14px] object-cover bg-emerald-600 flex-shrink-0 border border-white/10 shadow-sm"
                          />
                          <div className="min-w-0 flex-1 flex flex-col justify-center">
                            <p className="font-bold text-[17px] text-white truncate leading-[1.2]">
                              {displayName}
                            </p>
                            <p className="text-white/60 text-[14px] font-normal truncate mt-1 leading-[1.3]">
                              {displayEmail}
                            </p>
                          </div>
                        </div>

                        {/* Navigation Items with fixed 24px icon container & 50px height */}
                        <div className="p-2 flex flex-col gap-0.5">
                          {/* Manage Profiles */}
                          <button
                            onClick={() => {
                              setProfileOpen(false);
                              navigate('/profiles');
                            }}
                            className="w-full h-[50px] px-3.5 flex items-center gap-3.5 rounded-xl hover:bg-white/[0.08] transition-colors duration-150 text-left cursor-pointer group"
                            role="menuitem"
                          >
                            <div className="w-6 min-w-[24px] h-6 flex items-center justify-center flex-shrink-0 text-white/80 group-hover:text-white transition-colors">
                              <FiUsers size={20} />
                            </div>
                            <span className="font-semibold text-[16px] text-white/90 group-hover:text-white transition-colors truncate">
                              Manage Profiles
                            </span>
                          </button>

                          {/* My Insights */}
                          <button
                            onClick={() => {
                              setProfileOpen(false);
                              navigate('/insights');
                            }}
                            className="w-full h-[50px] px-3.5 flex items-center gap-3.5 rounded-xl hover:bg-white/[0.08] transition-colors duration-150 text-left cursor-pointer group"
                            role="menuitem"
                          >
                            <div className="w-6 min-w-[24px] h-6 flex items-center justify-center flex-shrink-0 text-white/80 group-hover:text-white transition-colors">
                              <FiTrendingUp size={20} />
                            </div>
                            <span className="font-semibold text-[16px] text-white/90 group-hover:text-white transition-colors truncate">
                              My Insights
                            </span>
                          </button>

                          {/* About CineVault */}
                          <button
                            onClick={() => {
                              setProfileOpen(false);
                              navigate('/about');
                            }}
                            className="w-full h-[50px] px-3.5 flex items-center gap-3.5 rounded-xl hover:bg-white/[0.08] transition-colors duration-150 text-left cursor-pointer group"
                            role="menuitem"
                          >
                            <div className="w-6 min-w-[24px] h-6 flex items-center justify-center flex-shrink-0 text-white/80 group-hover:text-white transition-colors">
                              <FiInfo size={20} />
                            </div>
                            <span className="font-semibold text-[16px] text-white/90 group-hover:text-white transition-colors truncate">
                              About CineVault
                            </span>
                          </button>

                          {/* Divider */}
                          <div className="h-[1px] bg-white/[0.08] w-full my-1" />

                          {/* Sign out */}
                          <button
                            onClick={handleLogout}
                            className="w-full h-[50px] px-3.5 flex items-center gap-3.5 rounded-xl hover:bg-red-500/10 transition-colors duration-150 text-left cursor-pointer group"
                            role="menuitem"
                          >
                            <div className="w-6 min-w-[24px] h-6 flex items-center justify-center flex-shrink-0 text-[#ff3b30] group-hover:text-red-400 transition-colors">
                              <FiLogOut size={20} />
                            </div>
                            <span className="font-semibold text-[16px] text-[#ff3b30] group-hover:text-red-400 transition-colors truncate">
                              Sign out
                            </span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Mobile Hamburger */}
                <button
                  onClick={() => setMobileOpen(!mobileOpen)}
                  className="md:hidden w-11 h-11 rounded-xl flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-all duration-200 flex-shrink-0"
                  aria-label="Open navigation menu"
                  aria-expanded={mobileOpen}
                >
                  <FiMenu size={22} />
                </button>
              </div>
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
