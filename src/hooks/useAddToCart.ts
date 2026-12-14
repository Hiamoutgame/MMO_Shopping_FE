import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { readApiError } from '../common/libs/apiError';
import { loginPathFor } from '../common/libs/returnTo';
import { useAuthStore } from '../common/stores/useAuthStore';
import { useCartStore } from '../common/stores/useCartStore';

export interface CartNotice {
  tone: 'success' | 'error';
  text: string;
}

export function useAddToCart() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const add = useCartStore((state) => state.add);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<CartNotice | null>(null);

  const addToCart = async (
    productVariantId: string,
    quantity: number,
    productName: string,
  ): Promise<boolean> => {
    if (!isAuthenticated) {
      navigate(loginPathFor(`${location.pathname}${location.search}`));
      return false;
    }
    setPending(true);
    setNotice(null);
    try {
      await add(productVariantId, quantity);
      setNotice({ tone: 'success', text: `Đã thêm ${productName} vào giỏ hàng.` });
      return true;
    } catch (error) {
      setNotice({ tone: 'error', text: readApiError(error, 'Không thể thêm vào giỏ hàng.') });
      return false;
    } finally {
      setPending(false);
    }
  };

  return { addToCart, pending, notice };
}
