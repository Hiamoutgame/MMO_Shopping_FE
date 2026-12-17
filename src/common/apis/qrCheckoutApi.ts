import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import { storage } from '../libs/storage';
import type {
  DirectCheckoutRequest,
  DirectCheckoutResult,
  PaymentStatusDto,
} from '../models/shopping';

const DIRECT_QR_SESSIONS_KEY = 'mmo_direct_qr_sessions_v1';
const LEGACY_QR_SESSIONS_KEY = 'mmo_local_qr_sessions_v1';
const LEGACY_QR_ORDERS_KEY = 'mmo_local_qr_orders_v1';

interface CreateDirectOrderInput {
  cartId?: string;
  email: string;
  voucherCode?: string;
  idempotencyKey: string;
}

function unwrapDirectCheckout(
  res: DirectCheckoutResult | { data: DirectCheckoutResult },
): DirectCheckoutResult {
  return 'data' in res ? res.data : res;
}

function readStoredSessions(): Record<string, DirectCheckoutResult> {
  return storage.get<Record<string, DirectCheckoutResult>>(DIRECT_QR_SESSIONS_KEY) ?? {};
}

function writeStoredSessions(map: Record<string, DirectCheckoutResult>): void {
  storage.set(DIRECT_QR_SESSIONS_KEY, map);
}

export const qrCheckoutApi = {
  clearLegacyQrStorage(): void {
    storage.remove(LEGACY_QR_SESSIONS_KEY);
    storage.remove(LEGACY_QR_ORDERS_KEY);
  },

  clearStoredQrSessions(): void {
    storage.remove(DIRECT_QR_SESSIONS_KEY);
  },

  getStoredDirectCheckout(orderId: string): DirectCheckoutResult | null {
    if (!orderId) return null;
    const map = readStoredSessions();
    return map[orderId] ?? null;
  },

  removeStoredDirectCheckout(orderId: string): void {
    if (!orderId) return;
    const map = readStoredSessions();
    if (!(orderId in map)) return;
    delete map[orderId];
    if (Object.keys(map).length === 0) {
      storage.remove(DIRECT_QR_SESSIONS_KEY);
    } else {
      writeStoredSessions(map);
    }
  },

  async createDirectOrder(input: CreateDirectOrderInput): Promise<DirectCheckoutResult> {
    const body: DirectCheckoutRequest = {
      ...(input.cartId ? { cartId: input.cartId } : {}),
      email: input.email,
      paymentMethod: 'SEPAY_DIRECT',
      ...(input.voucherCode ? { voucherCode: input.voucherCode } : {}),
    };

    const raw = await httpClient.post<DirectCheckoutResult | { data: DirectCheckoutResult }>(
      API_PATHS.CHECKOUT.DIRECT,
      body,
      { idempotencyKey: input.idempotencyKey, timeout: 30000 },
    );
    const result = unwrapDirectCheckout(raw);

    const map = readStoredSessions();
    map[result.orderId] = result;
    writeStoredSessions(map);

    return result;
  },

  async getPaymentStatus(orderId: string, paymentCode?: string): Promise<PaymentStatusDto> {
    return httpClient.get<PaymentStatusDto>(API_PATHS.ORDERS.PAYMENT_STATUS(orderId), {
      ...(paymentCode ? { params: { paymentCode } } : {}),
    });
  },
};
