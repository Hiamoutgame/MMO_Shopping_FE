import { create } from 'zustand';
import type { CartItemDto } from '../models/shopping';
import { shoppingApi } from '../apis/shoppingApi';
import { storage } from '../libs/storage';
import { APP_CONSTANTS } from '../const/app';
import { useAuthStore } from './useAuthStore';

type CartStatus = 'idle' | 'loading' | 'ready' | 'error';

function readPendingCartIds(): string[] {
  const raw = storage.get<unknown>(APP_CONSTANTS.STORAGE_KEYS.PENDING_CART_ITEMS, []);
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter((id): id is string => typeof id === 'string' && id.trim() !== '')));
}

function writePendingCartIds(ids: string[]): void {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  if (unique.length === 0) {
    storage.remove(APP_CONSTANTS.STORAGE_KEYS.PENDING_CART_ITEMS);
  } else {
    storage.set(APP_CONSTANTS.STORAGE_KEYS.PENDING_CART_ITEMS, unique);
  }
}

interface CartState {
  cartId: string | null;
  items: CartItemDto[];
  pendingItemIds: string[];
  status: CartStatus;
  syncWarning: string | null;
  load: () => Promise<void>;
  add: (inventoryItemId: string) => Promise<{ alreadyInCart?: boolean }>;
  remove: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  syncPendingItems: () => Promise<void>;
  clearSyncWarning: () => void;
  reset: () => void;
}

let cartGeneration = 0;
let inFlightSync: Promise<void> | null = null;

export const useCartStore = create<CartState>((set, get) => ({
  cartId: null,
  items: [],
  pendingItemIds: readPendingCartIds(),
  status: 'idle',
  syncWarning: null,

  load: async () => {
    const generation = cartGeneration;
    set({ status: 'loading' });
    try {
      const { cart } = await shoppingApi.getCart();
      // Đã đổi tài khoản trong lúc chờ: bỏ kết quả cũ.
      if (generation !== cartGeneration) return;
      set({ cartId: cart.id, items: cart.items, status: 'ready' });
    } catch {
      if (generation === cartGeneration) set({ status: 'error' });
    }
  },

  add: async (inventoryItemId) => {
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    if (!isAuthenticated) {
      const current = get().pendingItemIds;
      if (current.includes(inventoryItemId)) {
        return { alreadyInCart: true };
      }
      const next = [...current, inventoryItemId];
      writePendingCartIds(next);
      set({ pendingItemIds: next });
      return { alreadyInCart: false };
    }

    const generation = cartGeneration;
    const prevCount = get().items.length;
    const { cart } = await shoppingApi.addCartItem(inventoryItemId);
    if (generation !== cartGeneration) return {};
    set({ cartId: cart.id, items: cart.items, status: 'ready' });
    return { alreadyInCart: cart.items.length === prevCount && cart.items.some((i) => i.inventoryItemId === inventoryItemId) };
  },

  remove: async (itemId) => {
    const generation = cartGeneration;
    await shoppingApi.removeCartItem(itemId);
    if (generation !== cartGeneration) return;
    set((state) => ({ items: state.items.filter((item) => item.id !== itemId) }));
  },

  clear: async () => {
    const generation = cartGeneration;
    for (const item of get().items) {
      if (generation !== cartGeneration) return;
      await get().remove(item.id);
    }
  },

  syncPendingItems: async () => {
    if (!useAuthStore.getState().isAuthenticated) return;
    if (inFlightSync) return inFlightSync;

    inFlightSync = (async () => {
      const generation = cartGeneration;
      const pending = readPendingCartIds();
      if (pending.length === 0) {
        if (get().status === 'idle') {
          await get().load();
        }
        return;
      }

      let failedCount = 0;
      let latestCart: { id: string; items: CartItemDto[] } | null = null;

      for (const inventoryItemId of pending) {
        if (generation !== cartGeneration) return;
        try {
          const { cart } = await shoppingApi.addCartItem(inventoryItemId);
          latestCart = cart;
        } catch {
          failedCount += 1;
        }
      }

      if (generation !== cartGeneration) return;
      writePendingCartIds([]);
      set({
        pendingItemIds: [],
        syncWarning:
          failedCount > 0
            ? `${failedCount} tài khoản bạn chọn trước khi đăng nhập đã được mua hoặc không còn khả dụng.`
            : null,
      });

      if (latestCart) {
        set({ cartId: latestCart.id, items: latestCart.items, status: 'ready' });
      } else {
        await get().load();
      }
    })().finally(() => {
      inFlightSync = null;
    });

    return inFlightSync;
  },

  clearSyncWarning: () => set({ syncWarning: null }),

  reset: () => {
    cartGeneration += 1;
    set({
      cartId: null,
      items: [],
      pendingItemIds: readPendingCartIds(),
      status: 'idle',
      syncWarning: null,
    });
  },
}));

storage.remove(APP_CONSTANTS.STORAGE_KEYS.LEGACY_CART_STATE);

useAuthStore.subscribe((state, previous) => {
  if (state.user?.id === previous.user?.id) return;
  useCartStore.getState().reset();
  if (state.user) void useCartStore.getState().syncPendingItems();
});

export const selectCartCount = (state: CartState) =>
  state.items.length + state.pendingItemIds.length;
