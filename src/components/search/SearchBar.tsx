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
    <div className={`relative ${className}`}>
      {/* Leading icon */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none">
        {loading ? (
          <FiLoader size={20} className="animate-spin text-cv-red" />
        ) : (
          <FiSearch size={20} />
        )}
      </div>

      {/* Input */}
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
        className="input-dark !pl-12 !pr-12 !py-4 text-base w-full"
        autoComplete="off"
        spellCheck={false}
        aria-label="Search"
      />

      {/* Trailing clear button */}
      {value && (
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
          aria-label="Clear search"
        >
          <FiX size={18} />
        </button>
      )}
    </div>
  );
};

export default SearchBar;
