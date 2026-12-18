import type { Money } from './common';
import type { AdminPagedQuery, OrderStatus, PaymentStatus } from './admin';

export type PartnerScope =
  | 'products:read'
  | 'inventory:read'
  | 'orders:read'
  | 'orders:write';

export const PARTNER_SCOPES: PartnerScope[] = [
  'products:read',
  'inventory:read',
  'orders:read',
  'orders:write',
];

export const PARTNER_SCOPE_LABELS: Record<PartnerScope, string> = {
  'products:read': 'Xem sản phẩm (products:read)',
  'inventory:read': 'Xem tồn kho (inventory:read)',
  'orders:read': 'Xem đơn hàng & nhận nick (orders:read)',
  'orders:write': 'Tạo đơn hàng (orders:write)',
};

export type PartnerKeyStatus = 'ACTIVE' | 'REVOKED' | 'EXPIRED';

export interface PartnerAccountSummary {
  id: string;
  email: string;
  name: string | null;
  status?: string;
}

// ---------------------------------------------------------------------------
// Admin Partner Management
// ---------------------------------------------------------------------------

export interface AdminPartnerAccessDto {
  id: string;
  accountId: string;
  account?: PartnerAccountSummary;
  enabled: boolean;
  allowedScopes: PartnerScope[];
  ipWhitelist: string[];
  rateLimitPerMinute: number;
  maxActiveKeys: number;
  activeKeyCount?: number;
  note: string | null;
  grantedByAccountId: string | null;
  grantedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPartnerAccessQuery extends AdminPagedQuery {
  enabled?: boolean;
  search?: string;
}

export interface UpdatePartnerAccessRequest {
  enabled: boolean;
  allowedScopes?: PartnerScope[];
  ipWhitelist?: string[];
  rateLimitPerMinute?: number;
  maxActiveKeys?: number;
  note?: string | null;
}

export interface AdminPartnerKeyDto {
  id: string;
  accountId: string;
  account?: PartnerAccountSummary;
  name: string;
  keyPrefix: string;
  scopes: PartnerScope[];
  isActive: boolean;
  status: PartnerKeyStatus;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  revokedByAccountId: string | null;
  revokeReason: string | null;
  rotatedFromKeyId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPartnerKeysQuery extends AdminPagedQuery {
  accountId?: string;
  isActive?: boolean;
}

export interface RevokePartnerKeyRequest {
  reason?: string;
}

export interface PartnerRequestLogDto {
  id: string;
  accountId?: string | null;
  account?: PartnerAccountSummary | null;
  apiKeyId: string | null;
  keyPrefix: string | null;
  method: string;
  path: string;
  statusCode: number;
  errorCode: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  durationMs: number;
  createdAt: string;
}

export interface AdminPartnerLogsQuery extends AdminPagedQuery {
  accountId?: string;
  apiKeyId?: string;
  statusCode?: number;
  from?: string;
  to?: string;
}

export interface AdminPartnerReportRow {
  accountId: string;
  email: string | null;
  name: string | null;
  totalOrders: number;
  grossAmount: Money;
  refundedAmount: Money;
  netAmount: Money;
}

export interface AdminPartnerReportDto {
  totalOrders: number;
  grossAmount: Money;
  refundedAmount: Money;
  netAmount: Money;
  currency: string;
  byPartner: AdminPartnerReportRow[];
}

export interface AdminPartnerReportQuery {
  accountId?: string;
  from?: string;
  to?: string;
}

// ---------------------------------------------------------------------------
// User Partner Portal (/me/partner/*, /me/api-keys, /partner/docs)
// ---------------------------------------------------------------------------

export interface MyPartnerAccessDto {
  enabled: boolean;
  allowedScopes: PartnerScope[];
  ipWhitelist: string[];
  rateLimitPerMinute: number;
  maxActiveKeys: number;
  activeKeyCount: number;
  grantedAt: string | null;
  revokedAt: string | null;
}

export interface MyPartnerApiKeyDto {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: PartnerScope[];
  effectiveScopes: PartnerScope[];
  isActive: boolean;
  status: PartnerKeyStatus;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
  rotatedFromKeyId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePartnerApiKeyRequest {
  name: string;
  scopes?: PartnerScope[];
  expiresAt?: string;
}

export interface CreatePartnerApiKeyResponse {
  key: MyPartnerApiKeyDto;
  apiKey: string;
}

export interface RotatePartnerApiKeyResponse {
  key: MyPartnerApiKeyDto;
  revokedKeyId: string;
  apiKey: string;
}

export interface RevokePartnerApiKeyResponse {
  revoked: boolean;
  keyId: string;
}

export interface PartnerOrderItemDto {
  id: string;
  productId?: string | null;
  productVariantId?: string | null;
  productName: string;
  variantName: string | null;
  sku: string | null;
  unitPrice: Money;
  quantity: number;
  totalAmount: Money;
  warrantyExpiresAt: string | null;
}

export interface PartnerOrderDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  subtotal: Money;
  discountAmount: Money;
  totalAmount: Money;
  refundedAmount: Money;
  currency: string;
  partnerApiKeyId: string | null;
  partnerReference: string | null;
  placedAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  items: PartnerOrderItemDto[];
}

export interface MyPartnerOrdersQuery extends AdminPagedQuery {
  status?: OrderStatus;
  partnerReference?: string;
}

export interface MyPartnerLogsQuery extends AdminPagedQuery {
  apiKeyId?: string;
  statusCode?: number;
  from?: string;
  to?: string;
}

export interface PartnerOpenApiOperation {
  summary?: string;
  description?: string;
  parameters?: Array<{
    name: string;
    in: string;
    required?: boolean;
    schema?: Record<string, unknown>;
  }>;
  responses?: Record<string, { description?: string }>;
}

export interface PartnerOpenApiSpec {
  openapi: string;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  servers?: Array<{ url: string; description?: string }>;
  paths: Record<string, Record<string, PartnerOpenApiOperation>>;
  [key: string]: unknown;
}
