import React, { useRef, useEffect } from 'react';
import { FiSearch, FiX, FiLoader } from 'react-icons/fi';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  autoFocus?: boolean;
  loading?: boolean;
  id?: string;
  className?: string;
}

/**
 * SearchBar
 * ─────────
 * Controlled, reusable search input.
 * - Clears on ×  or Escape
 * - Debounce happens in the parent via onChange callback
 * - Shows spinner while loading
 */
const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onChange,
  onClear,
  placeholder = 'Search movies, TV shows, people...',
  autoFocus = false,
  loading = false,
  id = 'search-input',
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  const handleClear = () => {
    onChange('');
    onClear?.();
    inputRef.current?.focus();
  };

  return (
    <div className={`cinevault-search-box ${className}`}>
      {/* Dedicated fixed icon container — 24px wide, 100% height, flex centered */}
      <div className="cinevault-search-box__icon-wrapper" aria-hidden="true">
        {loading ? (
          <FiLoader size={21} className="animate-spin text-cv-red" />
        ) : (
          <FiSearch size={21} />
        )}
      </div>

      {/* Input — flex: 1, height: 100%, 14-16px left gap after icon, vertically centered */}
      <input
        ref={inputRef}
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') handleClear();
        }}
        placeholder={placeholder}
        className="cinevault-search-box__input"
        autoComplete="off"
        spellCheck={false}
        aria-label="Search"
      />

      {/* Trailing clear button — 40x40px, vertically centered, 8-12px right spacing */}
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="cinevault-search-box__clear-btn"
          aria-label="Clear search"
          title="Clear search (Esc)"
        >
          <FiX size={19} />
        </button>
      )}
    </div>
  );
};

export default SearchBar;
