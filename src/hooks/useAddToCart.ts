import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { readApiError } from '../common/libs/apiError';
import { loginPathFor } from '../common/libs/returnTo';
import { APP_CONSTANTS } from '../common/const/app';
import { useAuthStore } from '../common/stores/useAuthStore';
import { useCartStore } from '../common/stores/useCartStore';

export interface CartNotice {
  tone: 'success' | 'error';
  text: string;
  actionLabel?: string;
  actionTo?: string;
}

export function useAddToCart() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const add = useCartStore((state) => state.add);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<CartNotice | null>(null);

  const addToCart = async (
    inventoryItemId: string,
    productName: string,
    options?: { redirectToLogin?: boolean },
  ): Promise<boolean> => {
    if (!isAuthenticated) {
      await add(inventoryItemId);
      if (options?.redirectToLogin) {
        navigate(loginPathFor(APP_CONSTANTS.ROUTES.CART));
        return true;
      }
      setNotice({
        tone: 'success',
        text: `Đã lưu ${productName} vào giỏ tạm. Đăng nhập để giữ tài khoản và thanh toán.`,
        actionLabel: 'Đăng nhập ngay',
        actionTo: loginPathFor(`${location.pathname}${location.search}`),
      });
      return true;
    }

    setPending(true);
    setNotice(null);
    try {
      const result = await add(inventoryItemId);
      setNotice({
        tone: 'success',
        text: result.alreadyInCart
          ? `${productName} đã có trong giỏ hàng.`
          : `Đã thêm ${productName} vào giỏ hàng.`,
      });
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
