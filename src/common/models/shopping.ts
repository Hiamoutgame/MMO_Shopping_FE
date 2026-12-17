import type { Money } from './common';
import type { OrderStatus, PaymentStatus } from './admin';
import type { OrderPaymentMethod } from '../../components/PaymentMethodBadge/PaymentMethodBadge';

export interface CartItemDto {
  id: string;
  productVariantId: string;
  quantity: number;
  availableQuantity: number;
  isAvailable: boolean;
  variant: {
    id: string;
    name: string;
    price: Money;
    product: { id: string; name: string; slug: string; imageUrl: string | null } | null;
  } | null;
}

export interface CartDto {
  id: string;
  items: CartItemDto[];
}

export interface VoucherQuoteDto {
  code: string;
  discountAmount: Money;
  subtotal: Money;
  totalAmount: Money;
}

export interface OrderItemDto {
  id: string;
  productName: string;
  variantName: string;
  unitPrice: Money;
  quantity: number;
  totalAmount: Money;
  warrantyExpiresAt: string | null;
  // Chỉ có ở chi tiết đơn đã thanh toán của chính chủ.
  deliveryPayload?: unknown[];
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod?: OrderPaymentMethod;
  subtotal: Money;
  discountAmount: Money;
  totalAmount: Money;
  placedAt: string;
  items: OrderItemDto[];
}

export type QrOrderState =
  | 'WAITING_PAYMENT'
  | 'PREPARING_ACCOUNT'
  | 'SUCCEEDED'
  | 'EXPIRED';

export interface DirectCheckoutRequest {
  email: string;
  paymentMethod: 'SEPAY_DIRECT';
  voucherCode?: string;
}

export interface DirectCheckoutResult {
  orderId: string;
  orderNumber: string;
  totalAmount: Money;
  currency: 'VND';
  paymentCode: string;
  expiresAt: string;
  qrUrl: string;
  pollUrl: string;
  bankAccount: {
    bankCode: string;
    accountNumber: string;
    accountHolder: string;
    transferContent: string;
  };
}

export interface PaymentStatusDto {
  orderId: string;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  paidAt?: string;
  expiresAt?: string;
  remainingSeconds?: number;
}
