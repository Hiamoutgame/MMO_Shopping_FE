import type { Money } from './common';
import type { OrderStatus, PaymentStatus } from './admin';
import type { ProductPublicMetadataDto } from './catalog';
import type { OrderPaymentMethod } from '../../components/PaymentMethodBadge/PaymentMethodBadge';

export interface CartItemDto {
  id: string;
  inventoryItemId: string;
  price: Money | null;
  isPurchasable: boolean;
  inventoryItem: {
    previewImages: string[];
    publicMetadata: ProductPublicMetadataDto | null;
  } | null;
  product: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string | null;
    warrantyDurationDays: number | null;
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
  productId?: string | null;
  productName: string;
  variantName: string | null;
  sku?: string | null;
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
  paymentMethod?: OrderPaymentMethod | 'SEPAY_DIRECT' | null;
  subtotal: Money;
  discountAmount: Money;
  totalAmount: Money;
  placedAt: string;
  paidAt?: string | null;
  items: OrderItemDto[];
}

export type QrOrderState =
  | 'WAITING_PAYMENT'
  | 'PREPARING_ACCOUNT'
  | 'SUCCEEDED'
  | 'EXPIRED';

export interface DirectCheckoutRequest {
  cartId?: string;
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
