import { useMockApi } from './mock';

export const APP_CONSTANTS = {
  PAGE_SIZE: 12,
  STORAGE_KEYS: {
    ACCESS_TOKEN: 'mmo_access_token',
    REFRESH_TOKEN: 'mmo_refresh_token',
    // Giỏ hàng cũ lưu ở máy khách; chỉ còn dùng để dọn dữ liệu.
    LEGACY_CART_STATE: 'mmo_cart_state',
  },
  ROUTES: {
    HOME: '/',
    PRODUCTS: '/products',
    PRODUCT_DETAIL: '/products/:id',
    BUFF: '/buff',
    CART: '/cart',
    ORDERS: '/orders',
    ORDER_DETAIL: '/orders/:orderId',
    ORDER_PAYMENT: '/orders/:orderId/payment',
    WARRANTIES: '/warranties',
    WARRANTY_NEW: '/warranties/new',
    WARRANTY_DETAIL: '/warranties/:claimId',
    WALLET: '/wallet',
    SUPPORT: '/support',
    TICKETS: '/tickets',
    TICKET_DETAIL: '/tickets/:ticketId',
    FAVORITES: '/favorites',
    ACCOUNT: '/account',
    PARTNER_API: '/account/api',
    CASHBACK: '/cashback',
    POLICY: '/policy',
    CONTACT: '/contact',
    LOGIN: '/login',
    REGISTER: '/register',
    ADMIN: '/admin',
  },
} as const;

export const FEATURE_FLAGS = {
  CASHBACK: useMockApi || import.meta.env.VITE_ENABLE_CASHBACK === 'true',
} as const;
