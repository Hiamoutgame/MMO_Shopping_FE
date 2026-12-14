import { create } from 'zustand';
import { favoriteApi } from '../apis/favoriteApi';
import { useAuthStore } from './useAuthStore';

interface FavoritesState {
  favoriteIds: string[];
  loaded: boolean;
  loading: boolean;
  pendingIds: string[];
  ensureLoaded: (force?: boolean) => Promise<void>;
  toggleFavorite: (productId: string) => Promise<boolean>;
  removeLocal: (productId: string) => void;
  reset: () => void;
}

let inFlightLoad: Promise<void> | null = null;

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  favoriteIds: [],
  loaded: false,
  loading: false,
  pendingIds: [],

  async ensureLoaded(force = false) {
    if (!useAuthStore.getState().isAuthenticated) {
      get().reset();
      return;
    }
    if (!force && get().loaded) return;
    if (inFlightLoad) return inFlightLoad;

    set({ loading: true });
    inFlightLoad = favoriteApi
      .list({ page: 1, pageSize: 100 })
      .then((res) => {
        const ids = Array.from(
          new Set(
            res.items
              .map((item) => item.productId || item.product?.id || '')
              .filter(Boolean),
          ),
        );
        set({ favoriteIds: ids, loaded: true, loading: false });
      })
      .catch(() => {
        set({ loading: false });
      })
      .finally(() => {
        inFlightLoad = null;
      });

    return inFlightLoad;
  },

  async toggleFavorite(productId: string): Promise<boolean> {
    if (get().pendingIds.includes(productId)) {
      return get().favoriteIds.includes(productId);
    }
    const wasLiked = get().favoriteIds.includes(productId);
    set((state) => ({ pendingIds: [...state.pendingIds, productId] }));

    try {
      if (wasLiked) {
        await favoriteApi.remove(productId);
        set((state) => ({
          favoriteIds: state.favoriteIds.filter((id) => id !== productId),
          loaded: true,
        }));
        return false;
      } else {
        await favoriteApi.add(productId);
        set((state) => ({
          favoriteIds: state.favoriteIds.includes(productId)
            ? state.favoriteIds
            : [...state.favoriteIds, productId],
          loaded: true,
        }));
        return true;
      }
    } finally {
      set((state) => ({
        pendingIds: state.pendingIds.filter((id) => id !== productId),
      }));
    }
  },

  removeLocal(productId: string) {
    set((state) => ({
      favoriteIds: state.favoriteIds.filter((id) => id !== productId),
    }));
  },

  reset() {
    inFlightLoad = null;
    set({ favoriteIds: [], loaded: false, loading: false, pendingIds: [] });
  },
}));
