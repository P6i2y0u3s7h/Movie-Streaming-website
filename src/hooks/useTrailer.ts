import { useState, useCallback } from 'react';
import { getMovieVideos, getTVVideos, getTrailer } from '../services/tmdb';
import { useWatchHistory } from '../contexts/WatchHistoryContext';
import type { Movie } from '../types';
import toast from 'react-hot-toast';

interface UseTrailerReturn {
  trailerKey: string | null;
  trailerOpen: boolean;
  loading: boolean;
  openTrailer: (id: number, mediaType: 'movie' | 'tv', movieObj?: Partial<Movie>) => Promise<void>;
  closeTrailer: () => void;
}

/**
 * Fetches and manages YouTube trailer state for a given movie or TV show.
 * Finds the first video where site === "YouTube" && type === "Trailer".
 * Shows a toast if no trailer is available.
 */
export const useTrailer = (): UseTrailerReturn => {
  const [trailerKey, setTrailerKey] = useState<string | null>(null);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { addToHistory } = useWatchHistory();

  const openTrailer = useCallback(async (id: number, mediaType: 'movie' | 'tv', movieObj?: Partial<Movie>) => {
    setLoading(true);
    try {
      const fetcher = mediaType === 'tv' ? getTVVideos : getMovieVideos;
      const data = await fetcher(id);
      const trailer = getTrailer(data.results);
      if (!trailer) {
        toast.error('Trailer not available');
        return;
      }
      setTrailerKey(trailer.key);
      setTrailerOpen(true);

      // Automatically add to watch history when playing
      if (movieObj && id) {
        addToHistory({
          movieId: id,
          mediaType,
          title: movieObj.title || movieObj.name || 'Untitled',
          poster_path: movieObj.poster_path ?? null,
          backdrop_path: movieObj.backdrop_path ?? null,
          progress: 0,
        }).catch((err) => {
          console.warn('addToHistory error:', err);
        });
      }
    } catch {
      toast.error('Could not load trailer');
    } finally {
      setLoading(false);
    }
  }, [addToHistory]);

  const closeTrailer = useCallback(() => {
    setTrailerOpen(false);
    setTrailerKey(null);
  }, []);

  return { trailerKey, trailerOpen, loading, openTrailer, closeTrailer };
};

export default useTrailer;
