// Genre IDs from TMDB
export const MOVIE_GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

export const TV_GENRES: Record<number, string> = {
  10759: 'Action & Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  10762: 'Kids',
  9648: 'Mystery',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
  37: 'Western',
};

export const HOME_ROWS = [
  { title: '🔥 Trending Now', type: 'trending' },
  { title: '🎬 Popular Movies', type: 'popular_movies' },
  { title: '⭐ Top Rated', type: 'top_rated' },
  { title: '🆕 Upcoming', type: 'upcoming' },
  { title: '📺 Popular TV Shows', type: 'popular_tv' },
  { title: '💥 Action', type: 'genre_movie', genreId: 28 },
  { title: '🌋 Adventure', type: 'genre_movie', genreId: 12 },
  { title: '😂 Comedy', type: 'genre_movie', genreId: 35 },
  { title: '🎭 Drama', type: 'genre_movie', genreId: 18 },
  { title: '😱 Horror', type: 'genre_movie', genreId: 27 },
  { title: '🚀 Sci-Fi', type: 'genre_movie', genreId: 878 },
  { title: '💕 Romance', type: 'genre_movie', genreId: 10749 },
  { title: '🎨 Animation', type: 'genre_movie', genreId: 16 },
  { title: '📽️ Documentary', type: 'genre_movie', genreId: 99 },
];

export const SORT_OPTIONS = [
  { label: 'Popularity', value: 'popularity.desc' },
  { label: 'Rating', value: 'vote_average.desc' },
  { label: 'Release Date', value: 'release_date.desc' },
  { label: 'Title A-Z', value: 'original_title.asc' },
  { label: 'Revenue', value: 'revenue.desc' },
];

export const RATING_COLORS: Record<string, string> = {
  high: '#21d07a',
  medium: '#d2d531',
  low: '#e74c3c',
};

export const getRatingColor = (rating: number): string => {
  if (rating >= 7) return RATING_COLORS.high;
  if (rating >= 5) return RATING_COLORS.medium;
  return RATING_COLORS.low;
};

export const formatRuntime = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

export const formatDate = (dateValue?: any): string => {
  if (!dateValue) return 'Recently';
  let date: Date;
  if (dateValue instanceof Date) {
    date = dateValue;
  } else if (typeof dateValue === 'object' && 'toDate' in dateValue && typeof dateValue.toDate === 'function') {
    date = dateValue.toDate();
  } else if (typeof dateValue === 'object' && 'seconds' in dateValue) {
    date = new Date(dateValue.seconds * 1000);
  } else if (typeof dateValue === 'number') {
    date = new Date(dateValue);
  } else {
    date = new Date(String(dateValue));
  }
  if (isNaN(date.getTime())) return 'Recently';
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric'
  });
};

export const formatYear = (dateStr?: string): string => {
  if (!dateStr) return '';
  return new Date(dateStr).getFullYear().toString();
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
};

export const formatCurrency = (amount: number): string => {
  if (!amount) return 'N/A';
  return new Intl.NumberFormat('en-US', {
    style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1
  }).format(amount);
};

export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat('en-US', { notation: 'compact' }).format(num);
};

export const getAgeRating = (movie: { adult?: boolean }): string => {
  return movie.adult ? 'A' : 'U/A';
};

export const debounce = <T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const AVATAR_OPTIONS = [
  'https://api.dicebear.com/7.x/adventurer/svg?seed=Felix',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=Casper',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=Mia',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=Zoe',
  'https://api.dicebear.com/7.x/adventurer/svg?seed=Leo',
];
