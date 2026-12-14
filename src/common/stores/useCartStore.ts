import { create } from 'zustand';
import type { CartItemDto } from '../models/shopping';
import { shoppingApi } from '../apis/shoppingApi';
import { storage } from '../libs/storage';
import { APP_CONSTANTS } from '../const/app';
import { useAuthStore } from './useAuthStore';

type CartStatus = 'idle' | 'loading' | 'ready' | 'error';

interface CartState {
  items: CartItemDto[];
  status: CartStatus;
  load: () => Promise<void>;
  add: (productVariantId: string, quantity: number) => Promise<void>;
  setQuantity: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  clear: () => Promise<void>;
  reset: () => void;
}

let cartGeneration = 0;

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  status: 'idle',

  load: async () => {
    const generation = cartGeneration;
    set({ status: 'loading' });
    try {
      const { cart } = await shoppingApi.getCart();
      // Đã đổi tài khoản trong lúc chờ: bỏ kết quả cũ.
      if (generation !== cartGeneration) return;
      set({ items: cart.items, status: 'ready' });
    } catch {
      if (generation === cartGeneration) set({ status: 'error' });
    }
  },

  add: async (productVariantId, quantity) => {
    const generation = cartGeneration;
    const { cart } = await shoppingApi.addCartItem(productVariantId, quantity);
    if (generation !== cartGeneration) return;
    set({ items: cart.items, status: 'ready' });
  },

  setQuantity: async (itemId, quantity) => {
    if (quantity <= 0) return get().remove(itemId);
    const generation = cartGeneration;
    const { cart } = await shoppingApi.updateCartItem(itemId, quantity);
    if (generation !== cartGeneration) return;
    set({ items: cart.items, status: 'ready' });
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

  reset: () => {
    cartGeneration += 1;
    set({ items: [], status: 'idle' });
  },
}));

storage.remove(APP_CONSTANTS.STORAGE_KEYS.LEGACY_CART_STATE);

useAuthStore.subscribe((state, previous) => {
  if (state.user?.id === previous.user?.id) return;
  useCartStore.getState().reset();
  if (state.user) void useCartStore.getState().load();
});

export const selectCartCount = (state: CartState) =>
  state.items.reduce((total, item) => total + item.quantity, 0);
