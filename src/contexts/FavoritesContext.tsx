import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import {
  subscribeFavorites,
  addToFavorites,
  removeFromFavorites,
  isFavorite as checkFavorite,
} from '../firebase/firestore';
import { useAuth } from './AuthContext';
import type { FavoriteItem } from '../types';
import toast from 'react-hot-toast';

interface FavoritesContextType {
  favorites: FavoriteItem[];
  loading: boolean;
  isFavorite: (movieId: number, mediaType: string) => boolean;
  toggleFavorite: (item: Omit<FavoriteItem, 'id' | 'uid' | 'addedAt'>) => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextType>({
  favorites: [],
  loading: false,
  isFavorite: () => false,
  toggleFavorite: async () => {},
});

export const useFavorites = () => useContext(FavoritesContext);

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading: authLoading } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Wait for Firebase Auth to finish its initial check before acting.
    if (authLoading) return;

    if (!currentUser) {
      setFavorites([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = subscribeFavorites(currentUser.uid, (items) => {
      setFavorites(items);
      setLoading(false);
    });
    return unsub;
  }, [currentUser, authLoading]);

  const isFavorite = useCallback(
    (movieId: number, mediaType: string) => checkFavorite(favorites, movieId, mediaType),
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (item: Omit<FavoriteItem, 'id' | 'uid' | 'addedAt'>) => {
      if (!currentUser) {
        toast.error('Please sign in to add to your list');
        return;
      }
      const already = isFavorite(item.movieId, item.mediaType);
      try {
        if (already) {
          await removeFromFavorites(currentUser.uid, item.movieId, item.mediaType);
          toast.success('Removed from My List');
        } else {
          await addToFavorites(currentUser.uid, item);
          toast.success('Added to My List');
        }
      } catch {
        toast.error('Something went wrong');
      }
    },
    [currentUser, isFavorite]
  );

  return (
    <FavoritesContext.Provider value={{ favorites, loading, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export default FavoritesContext;
