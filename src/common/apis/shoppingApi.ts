import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type { PaginatedResponse } from '../models/common';
import type { CartDto, OrderDto, VoucherQuoteDto } from '../models/shopping';

// Checkout khóa kho và ví trong một transaction nên cần dài hơn timeout mặc định.
const CHECKOUT_TIMEOUT_MS = 30000;

export interface CreateProductViewRequest {
  productId: string;
  sessionId?: string;
  source?: string;
}

export const shoppingApi = {
  recordProductView(payload: CreateProductViewRequest): Promise<{ productView: { id: string } }> {
    return httpClient.post<{ productView: { id: string } }>(
      API_PATHS.PRODUCT_VIEWS.CREATE,
      payload,
    );
  },

  getCart: () => httpClient.get<{ cart: CartDto }>(API_PATHS.CART.GET),

  addCartItem: (productVariantId: string, quantity: number) =>
    httpClient.post<{ cart: CartDto }>(API_PATHS.CART.ADD_ITEM, { productVariantId, quantity }),

  updateCartItem: (id: string, quantity: number) =>
    httpClient.patch<{ cart: CartDto }>(API_PATHS.CART.UPDATE_ITEM(id), { quantity }),

  removeCartItem: (id: string) =>
    httpClient.delete<{ deleted: boolean }>(API_PATHS.CART.REMOVE_ITEM(id)),

  validateVoucher: (code: string) =>
    httpClient.post<{ voucher: VoucherQuoteDto }>(API_PATHS.VOUCHERS.VALIDATE, { code }),

  /** idempotencyKey giữ nguyên khi bấm lại sau lỗi mạng để không trừ ví hai lần. */
  checkout: (voucherCode: string | undefined, idempotencyKey: string) =>
    httpClient.post<{ order: OrderDto }>(
      API_PATHS.CHECKOUT.CREATE,
      voucherCode ? { voucherCode } : {},
      { idempotencyKey, timeout: CHECKOUT_TIMEOUT_MS },
    ),

  listOrders: (query: { page: number; pageSize: number }) =>
    httpClient.get<PaginatedResponse<OrderDto>>(API_PATHS.ORDERS.LIST, { params: query }),

  getOrder: (id: string) => httpClient.get<{ order: OrderDto }>(API_PATHS.ORDERS.DETAIL(id)),
};
