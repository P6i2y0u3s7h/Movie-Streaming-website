import { useState, useCallback } from 'react';
import { getMovieVideos, getTVVideos, getTrailer } from '../services/tmdb';
import toast from 'react-hot-toast';

interface UseTrailerReturn {
  trailerKey: string | null;
  trailerOpen: boolean;
  loading: boolean;
  openTrailer: (id: number, mediaType: 'movie' | 'tv') => Promise<void>;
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

  const openTrailer = useCallback(async (id: number, mediaType: 'movie' | 'tv') => {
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
    } catch {
      toast.error('Could not load trailer');
    } finally {
      setLoading(false);
    }
  }, []);

  const closeTrailer = useCallback(() => {
    setTrailerOpen(false);
    setTrailerKey(null);
  }, []);

  return { trailerKey, trailerOpen, loading, openTrailer, closeTrailer };
};

export default useTrailer;
