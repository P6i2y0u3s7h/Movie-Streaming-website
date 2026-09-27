import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FiSearch, FiX } from 'react-icons/fi';

interface NavbarSearchProps {
  className?: string;
}

const NavbarSearch: React.FC<NavbarSearchProps> = ({ className = '' }) => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  // Close search when route changes
  useEffect(() => {
    setIsSearchOpen(false);
  }, [location.pathname]);

  // Focus input automatically when search opens
  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => {
        if (window.innerWidth < 640) {
          mobileInputRef.current?.focus();
        } else {
          inputRef.current?.focus();
        }
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  // Global keyboard shortcuts: Cmd+K / Ctrl+K to toggle, Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen]);

  // Click outside search container to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    if (isSearchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isSearchOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
      setIsSearchOpen(false);
    }
  };

  const handleClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsSearchOpen(false);
    setQuery('');
    if (location.pathname === '/search') {
      navigate('/search', { replace: true });
    }
  };

  const handleIconClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isSearchOpen) {
      setIsSearchOpen(true);
    } else if (query.trim()) {
      handleSubmit(e);
    } else {
      inputRef.current?.focus();
    }
  };

  return (
    <div ref={containerRef} className={`relative flex items-center ${className}`}>
      {/* ── Desktop & Tablet: Smoothly Expanding Search Box (Hidden by default, opens on icon click) ── */}
      <form
        onSubmit={handleSubmit}
        className={`header-search-box ${
          isSearchOpen ? 'header-search-box--open' : 'header-search-box--closed'
        }`}
        onClick={() => {
          if (!isSearchOpen) setIsSearchOpen(true);
        }}
        role="search"
        aria-label="Search CineVault"
      >
        {/* Search Icon Button — 44px/48px wide, 100% height, vertically centered */}
        <button
          type={isSearchOpen && query.trim() ? 'submit' : 'button'}
          onClick={handleIconClick}
          className="header-search-box__icon-btn"
          aria-label={isSearchOpen ? 'Submit search' : 'Open search'}
          title={isSearchOpen ? 'Search' : 'Search (⌘K)'}
        >
          <FiSearch size={21} strokeWidth={2} />
        </button>

        {/* Search Input — smoothly revealed when open, 100% height, zero top/bottom padding */}
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search movies, TV shows..."
          className={`header-search-box__input ${
            isSearchOpen
              ? 'flex-1 opacity-100 pointer-events-auto'
              : 'w-0 opacity-0 pointer-events-none p-0'
          }`}
          autoComplete="off"
          spellCheck={false}
          aria-label="Search movies, TV shows..."
          tabIndex={isSearchOpen ? 0 : -1}
        />

        {/* Close X Button — smoothly closes search box & clears query */}
        {isSearchOpen && (
          <button
            type="button"
            onClick={handleClose}
            className="header-search-box__close-btn"
            aria-label="Close search"
            title="Close (Esc)"
          >
            <FiX size={18} strokeWidth={2.2} />
          </button>
        )}
      </form>

      {/* ── Mobile: 44px Compact Search Button (Closed state) ── */}
      <button
        type="button"
        onClick={() => setIsSearchOpen(true)}
        className="sm:hidden w-11 h-11 rounded-xl flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors flex-shrink-0 cursor-pointer"
        aria-label="Open search"
      >
        <FiSearch size={21} strokeWidth={2} />
      </button>

      {/* ── Mobile: Floating Search Overlay (Open state) ── */}
      {isSearchOpen && (
        <div className="sm:hidden fixed top-[11px] left-3 right-3 h-[50px] z-50 bg-[#121217] border border-white/20 rounded-[14px] shadow-[0_8px_32px_rgba(0,0,0,0.85)] flex items-center overflow-hidden">
          <div className="w-11 min-w-[44px] h-full flex items-center justify-center text-cv-red flex-shrink-0">
            <FiSearch size={21} strokeWidth={2} />
          </div>
          <form onSubmit={handleSubmit} className="flex-1 h-full flex items-center min-w-0">
            <input
              ref={mobileInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search movies, TV shows..."
              className="w-full h-full bg-transparent text-white font-medium text-[16px] outline-none border-none p-0 placeholder-white/40"
              autoComplete="off"
              spellCheck={false}
            />
          </form>
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                mobileInputRef.current?.focus();
              }}
              className="w-9 h-9 flex items-center justify-center text-white/50 hover:text-white mr-1 cursor-pointer flex-shrink-0"
              aria-label="Clear query"
            >
              <FiX size={17} strokeWidth={2.2} />
            </button>
          )}
          <button
            type="button"
            onClick={handleClose}
            className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 rounded-lg mr-1 cursor-pointer flex-shrink-0"
            aria-label="Close search"
          >
            <FiX size={20} strokeWidth={2.2} />
          </button>
        </div>
      )}
    </div>
  );
};

export default NavbarSearch;
