import type { Money, PaginatedResponse } from './common';

// ---------------------------------------------------------------------------
// Shared pagination query
// ---------------------------------------------------------------------------

export interface AdminPagedQuery {
  page?: number;
  pageSize?: number;
}

// ---------------------------------------------------------------------------
// System: dashboard / report / audit
// ---------------------------------------------------------------------------

export interface RangeMetricsDto {
  revenue: { gross: Money; refunded: Money; net: Money; currency: string };
  orders: { total: number; paid: number; byStatus: Record<string, number> };
  users: { new: number };
  productViews: { total: number; authenticated: number; anonymous: number };
  supportCodeRequests: { total: number; byStatus: Record<string, number> };
}

export interface InventorySnapshotDto {
  total: number;
  byStatus: Record<string, number>;
}

export interface DashboardOverviewDto {
  last24Hours: RangeMetricsDto;
  last30Days: RangeMetricsDto;
  current: {
    users: { total: number };
    orders: { pending: number; processing: number };
    inventory: InventorySnapshotDto;
    supportCodeRequests: { total: number; byStatus: Record<string, number> };
  };
}

export interface ReportSummaryDto {
  period: { from: string; to: string; timezone: string };
  revenue: { gross: Money; refunded: Money; net: Money; currency: string };
  orders: { total: number; paid: number; byStatus: Record<string, number> };
  users: { total: number; new: number };
  inventory: InventorySnapshotDto;
  productViews: { total: number; authenticated: number; anonymous: number };
  supportCodeRequests: { total: number; byStatus: Record<string, number> };
}

export interface AuditLogDto {
  id: string;
  actor: { id: string; email: string; name: string | null } | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

export interface AuditLogQuery extends AdminPagedQuery {
  actorId?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
}

// ---------------------------------------------------------------------------
// Identity: accounts / roles
// ---------------------------------------------------------------------------

export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface AdminRoleDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
}

export interface AdminAccountDto {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  status: AccountStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  role: AdminRoleDto | null;
}

export interface AdminAccountQuery extends AdminPagedQuery {
  search?: string;
  role?: string;
  status?: AccountStatus;
}

export interface CreateAccountRequest {
  email: string;
  password: string;
  roleCode: string;
  displayName?: string;
  phone?: string;
  status?: AccountStatus;
}

export interface UpdateAccountRequest {
  email?: string;
  password?: string;
  roleCode?: string;
  displayName?: string;
  phone?: string;
  status?: AccountStatus;
}

// ---------------------------------------------------------------------------
// Catalog: categories / products / variants
// ---------------------------------------------------------------------------

export type CategoryStatus = 'ACTIVE' | 'INACTIVE';
export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'DRAFT' | 'ARCHIVED';
export type VariantStatus = 'ACTIVE' | 'INACTIVE';
export type FulfillmentType = 'AUTO' | 'MANUAL' | 'EXTERNAL';

export interface AdminCategoryDto {
  id: string;
  name: string;
  slug: string;
  status: CategoryStatus;
  description: string | null;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminVariantDto {
  id: string;
  sku: string;
  name: string;
  price: Money;
  currency: string;
  status: VariantStatus;
  fulfillmentType: FulfillmentType;
  warrantyDays: number | null;
  availableQuantity: number;
}

export interface AdminProductDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrls: string[] | null;
  status: ProductStatus;
  primaryCategory: { id: string; name: string; slug: string } | null;
  categories: { id: string; name: string; slug: string }[];
  variants: AdminVariantDto[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminCategoryQuery extends AdminPagedQuery {
  search?: string;
  status?: CategoryStatus;
}

export interface AdminProductQuery extends AdminPagedQuery {
  search?: string;
  status?: ProductStatus;
  categoryId?: string;
}

export interface CreateCategoryRequest {
  name: string;
  slug?: string;
  parentId?: string | null;
  status?: CategoryStatus;
  description?: string;
}

export interface UpdateCategoryRequest {
  name?: string;
  slug?: string;
  parentId?: string | null;
  status?: CategoryStatus;
  description?: string;
}

export interface CreateProductRequest {
  name: string;
  slug?: string;
  description?: string;
  imageUrls?: string[];
  categoryIds?: string[];
  primaryCategoryId?: string | null;
  status?: ProductStatus;
}

export interface UpdateProductRequest {
  name?: string;
  slug?: string;
  description?: string;
  imageUrls?: string[];
  categoryIds?: string[];
  primaryCategoryId?: string | null;
  status?: ProductStatus;
}

export interface CreateVariantRequest {
  sku: string;
  name: string;
  price: string;
  currency?: string;
  status?: VariantStatus;
  fulfillmentType: FulfillmentType;
  warrantyDays?: number | null;
}

export interface UpdateVariantRequest {
  name?: string;
  price?: string;
  status?: VariantStatus;
  fulfillmentType?: FulfillmentType;
  warrantyDays?: number | null;
}

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export type InventoryStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'VOID';

export interface InventoryPublicMetadata {
  followerCount: number;
  videoCount: number;
  niche: string;
}

export interface AdminInventoryItemDto {
  id: string;
  productVariantId: string;
  orderItemId: string | null;
  status: InventoryStatus;
  reservedUntil: string | null;
  soldAt: string | null;
  // Dòng nhập trước khi có trường này là object rỗng.
  publicMetadata: Partial<InventoryPublicMetadata>;
  metadata: Record<string, unknown> | null;
  encryptionKeyVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminInventoryQuery extends AdminPagedQuery {
  status?: InventoryStatus;
  productVariantId?: string;
}

export interface CreateInventoryItemRequest {
  productVariantId: string;
  payload: Record<string, unknown>;
  publicMetadata: InventoryPublicMetadata;
  metadata?: Record<string, unknown>;
}

export interface UpdateInventoryItemRequest {
  productVariantId?: string;
  payload?: Record<string, unknown>;
  status?: InventoryStatus;
  publicMetadata: InventoryPublicMetadata;
  metadata?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Commerce: orders / vouchers
// ---------------------------------------------------------------------------

export type OrderStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT';

export interface AdminOrderItemDto {
  id: string;
  productVariantId: string;
  productName: string;
  variantName: string;
  sku: string;
  unitPrice: Money;
  quantity: number;
  totalAmount: Money;
  warrantyExpiresAt: string | null;
}

export interface AdminOrderDto {
  id: string;
  accountId: string;
  voucherId: string | null;
  orderNumber: string;
  orderType: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  subtotal: Money;
  discountAmount: Money;
  totalAmount: Money;
  refundedAmount: Money;
  currency: string;
  placedAt: string;
  items: AdminOrderItemDto[];
}

export interface AdminOrderQuery extends AdminPagedQuery {
  accountId?: string;
  status?: OrderStatus;
}

export interface AdminVoucherDto {
  id: string;
  code: string;
  name: string;
  discountType: DiscountType;
  discountValue: Money;
  minimumOrderAmount: Money | null;
  maximumDiscountAmount: Money | null;
  usageLimit: number;
  perAccountLimit: number;
  usedCount: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVoucherRequest {
  code: string;
  name: string;
  discountType: DiscountType;
  discountValue: string;
  minimumOrderAmount?: string;
  maximumDiscountAmount?: string;
  usageLimit: number;
  perAccountLimit?: number;
  startsAt: string;
  endsAt: string;
  isActive?: boolean;
}

export interface UpdateVoucherRequest {
  code?: string;
  name?: string;
  discountType?: DiscountType;
  discountValue?: string;
  minimumOrderAmount?: string | null;
  maximumDiscountAmount?: string | null;
  usageLimit?: number;
  perAccountLimit?: number;
  startsAt?: string;
  endsAt?: string;
  isActive?: boolean;
}

// ---------------------------------------------------------------------------
// Finance: payment transactions / wallet ledgers
// ---------------------------------------------------------------------------

export type PaymentTransactionStatus =
  | 'PENDING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED';

export type WalletTransactionType = 'CREDIT' | 'DEBIT';

export interface AdminPaymentTransactionDto {
  id: string;
  accountId: string;
  provider: string;
  merchantReference: string;
  providerTransactionId: string | null;
  type: string;
  amount: Money;
  currency: string;
  status: PaymentTransactionStatus;
  metadata: Record<string, unknown> | null;
  completedAt: string | null;
  createdAt: string;
}

export interface AdminWalletLedgerDto {
  id: string;
  walletId: string;
  orderId: string | null;
  paymentTransactionId: string | null;
  type: WalletTransactionType;
  amount: Money;
  balanceBefore: Money;
  balanceAfter: Money;
  status: string;
  purpose: string;
  description: string | null;
  createdAt: string;
}

export interface AdminPaymentQuery extends AdminPagedQuery {
  accountId?: string;
  status?: PaymentTransactionStatus;
}

export interface AdminWalletLedgerQuery extends AdminPagedQuery {
  accountId?: string;
  purpose?: string;
}

export type PaymentEventStatus =
  | 'RECEIVED'
  | 'PROCESSED'
  | 'IGNORED'
  | 'NEEDS_REVIEW'
  | 'RESOLVED';

export interface AdminPaymentEventDto {
  id: string;
  provider: string;
  providerEventId: string;
  source: 'WEBHOOK' | 'SYNC';
  status: PaymentEventStatus;
  reason: string | null;
  note: string | null;
  transferType: string;
  amount: Money;
  paymentCode: string | null;
  content: string | null;
  referenceCode: string | null;
  accountNumber: string | null;
  transactionDate: string | null;
  deliveryCount: number;
  paymentTransactionId: string | null;
  walletTransactionId: string | null;
  resolvedBy: string | null;
  processedAt: string | null;
  lastReceivedAt: string;
  createdAt: string;
  rawPayload?: Record<string, unknown>;
}

export interface AdminPaymentEventQuery extends AdminPagedQuery {
  status?: PaymentEventStatus;
  search?: string;
}

export interface ResolvePaymentEventRequest {
  action: 'CREDIT' | 'IGNORE';
  accountId?: string;
  note: string;
}

export interface SepaySyncResult {
  fetched: number;
  candidates: number;
  newlyProcessed: number;
  needsReview: number;
  alreadyRecorded: number;
}

export interface WalletReconciliationReport {
  checkedAt: string;
  ok: boolean;
  walletsChecked: number;
  totalBalance: Money;
  eventsNeedingReview: number;
  walletMismatches: Array<{
    walletId: string;
    accountId: string;
    email: string | null;
    balance: Money;
    ledgerNet: Money;
    entries: number;
    brokenLinks: number;
  }>;
  paymentIssues: Array<Record<string, unknown>>;
  orphanLedgers: Array<Record<string, unknown>>;
  eventsWithoutLedger: Array<Record<string, unknown>>;
}

// ---------------------------------------------------------------------------
// Pagination aliases for readability in pages
// ---------------------------------------------------------------------------

export type AdminPaged<T> = PaginatedResponse<T>;

// ---------------------------------------------------------------------------
// Accounts balance adjustment & own wallet credit (Section 4.2, 5)
// ---------------------------------------------------------------------------

export interface AdminLedger {
  id: string;
  walletId: string;
  orderId: string | null;
  paymentTransactionId: string | null;
  type: 'CREDIT' | 'DEBIT';
  amount: Money;
  balanceBefore: Money;
  balanceAfter: Money;
  status: string;
  purpose: string;
  description: string | null;
  reason: string | null;
  createdByAccountId: string | null;
  refType: string | null;
  refId: string | null;
  createdAt: string;
}

export interface AdjustBalanceRequest {
  direction: 'CREDIT' | 'DEBIT';
  amount: string;
  reason: string;
}

export interface CreditOwnWalletRequest {
  amount: string;
}

// ---------------------------------------------------------------------------
// Support Tickets (Section 4.3, 5)
// ---------------------------------------------------------------------------

export type TicketStatus =
  | 'OPEN'
  | 'PENDING_ADMIN'
  | 'PENDING_USER'
  | 'RESOLVED'
  | 'CLOSED';

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderAccountId: string | null;
  senderType: 'USER' | 'ADMIN' | 'SYSTEM';
  body: string;
  attachments: Record<string, unknown>[] | null;
  createdAt: string;
}

export interface AdminTicket {
  id: string;
  accountId: string;
  subject: string;
  status: TicketStatus;
  lastMessageAt: string | null;
  metadata: Record<string, unknown> | null;
  messages?: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminTicketQuery extends AdminPagedQuery {
  status?: TicketStatus;
  accountId?: string;
}

export interface TicketReplyRequest {
  body: string;
  attachments?: Record<string, unknown>[];
}

export interface UpdateTicketStatusRequest {
  status: TicketStatus;
}

// ---------------------------------------------------------------------------
// Activity Logs (Section 4.4, 5)
// ---------------------------------------------------------------------------

export type ActivityAction =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'PURCHASE'
  | 'DEPOSIT'
  | 'PASSWORD_CHANGED'
  | 'PROFILE_UPDATED'
  | 'IP_AUTO_BLOCKED'
  | 'ACCOUNT_AUTO_LOCKED';

export interface ActivityLog {
  id: string;
  accountId: string | null;
  action: ActivityAction;
  ipAddress: string | null;
  userAgent: string | null;
  refType: string | null;
  refId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface ActivityLogQuery extends AdminPagedQuery {
  action?: ActivityAction;
  accountId?: string;
  ip?: string;
  from?: string;
  to?: string;
}

// ---------------------------------------------------------------------------
// Integration Endpoints (Section 4.5, 5)
// ---------------------------------------------------------------------------

export type IntegrationAuthType = 'NONE' | 'API_KEY' | 'BEARER_TOKEN' | 'HMAC';

export interface IntegrationEndpoint {
  id: string;
  code: string;
  name: string;
  baseUrl: string;
  submitPath: string;
  callbackPath: string | null;
  authType: IntegrationAuthType;
  credentialsConfigured: boolean;
  secretKeyVersion: number;
  timeoutMs: number;
  priority: number;
  active: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationTestResult {
  id: string;
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  error?: string;
}

export interface IntegrationEndpointQuery extends AdminPagedQuery {
  active?: boolean;
}

export interface CreateIntegrationEndpointRequest {
  code: string;
  name: string;
  baseUrl: string;
  authType: IntegrationAuthType;
  timeoutMs: number;
  priority: number;
  active: boolean;
  submitPath?: string;
  callbackPath?: string;
  credentials?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}

export type UpdateIntegrationEndpointRequest = Partial<
  Omit<CreateIntegrationEndpointRequest, 'code' | 'credentials'>
>;

// ---------------------------------------------------------------------------
// Coupons Scope & Stats (Section 4.6, 5)
// ---------------------------------------------------------------------------

export interface CouponStatsDto {
  totalUsage: number;
  uniqueUsers: number;
  totalDiscount: Money;
  averageDiscount: Money;
}

export interface CouponUsage {
  id: string;
  voucherId: string;
  accountId: string;
  orderId: string;
  discountAmount: Money;
  usedAt: string;
}

export interface CouponProductScopeDto {
  id: string;
  voucherId: string;
  productId: string;
  product?: { id: string; name: string; slug?: string } | null;
}

export interface CouponSeasonScopeDto {
  id: string;
  voucherId: string;
  seasonId: string;
  season?: { id: string; name: string; slug?: string } | null;
}

export interface CouponPackageScopeDto {
  id: string;
  voucherId: string;
  packageId: string;
  package?: { id: string; name: string; slug?: string } | null;
}

// ---------------------------------------------------------------------------
// Seasons & Packages (Section 4.7, 4.8, 5)
// ---------------------------------------------------------------------------

export type SeasonStatus =
  | 'DRAFT'
  | 'UPCOMING'
  | 'ACTIVE'
  | 'PAUSED'
  | 'ENDED'
  | 'ARCHIVED';

export interface Season {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  startDate: string;
  endDate: string;
  status: SeasonStatus;
  metadata?: Record<string, unknown> | null;
}

export interface CreateSeasonRequest {
  name: string;
  slug: string;
  startDate: string;
  endDate: string;
  description?: string;
  bannerUrl?: string;
  status?: SeasonStatus;
  metadata?: Record<string, unknown>;
}

export type UpdateSeasonRequest = Partial<Omit<CreateSeasonRequest, 'slug'>>;

export interface PackageProductInput {
  productId: string;
  quantity: number;
}

export interface Package {
  id: string;
  seasonId: string | null;
  name: string;
  slug: string;
  description: string | null;
  quantity: number;
  displayPrice: Money;
  unitPrice: Money;
  isActive: boolean;
  startDate: string | null;
  endDate: string | null;
  applicableRoles?: string[];
  sortOrder?: number;
  products?: Array<{ id?: string; productId: string; quantity: number; product?: { id: string; name: string } }>;
}

export interface CreatePackageRequest {
  name: string;
  slug: string;
  quantity: number;
  displayPrice: string;
  unitPrice: string;
  applicableRoles: string[];
  products: PackageProductInput[];
  seasonId?: string;
  description?: string;
  sortOrder?: number;
  startDate?: string;
  endDate?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdatePackageRequest {
  name?: string;
  quantity?: number;
  displayPrice?: string;
  unitPrice?: string;
  applicableRoles?: string[];
  description?: string;
  sortOrder?: number;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
  metadata?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Purchase & Cost Tiers (Section 4.9, 5)
// ---------------------------------------------------------------------------

export interface PurchaseBatch {
  id: string;
  productId: string;
  seasonId: string | null;
  batchNumber: string;
  quantity: number;
  costPerUnit: Money;
  totalCost: Money;
  supplier: string | null;
  purchaseDate: string;
  notes: string | null;
}

export interface CreatePurchaseBatchRequest {
  productId: string;
  batchNumber: string;
  quantity: number;
  costPerUnit: string;
  purchaseDate: string;
  seasonId?: string;
  supplier?: string;
  notes?: string;
}

export interface UpdatePurchaseBatchRequest {
  batchNumber?: string;
  quantity?: number;
  costPerUnit?: string;
  supplier?: string;
  purchaseDate?: string;
  notes?: string;
}

export interface CostTier {
  id: string;
  productId: string;
  quantityFrom: number;
  quantityTo: number | null;
  costPerUnit: Money;
  isActive: boolean;
}

export interface CreateCostTierRequest {
  productId: string;
  quantityFrom: number;
  costPerUnit: string;
  quantityTo?: number;
}

export interface UpdateCostTierRequest {
  quantityFrom?: number;
  quantityTo?: number;
  costPerUnit?: string;
  isActive?: boolean;
}

export interface CostCalculationResult {
  cost: Money;
}

export interface AverageCostResult {
  averageCost: Money;
}

// ---------------------------------------------------------------------------
// Analytics: Profit & Test Campaigns (Section 4.10, 4.11, 5)
// ---------------------------------------------------------------------------

export interface ProfitRecord {
  id: string;
  orderId: string;
  productId: string;
  seasonId: string | null;
  quantity: number;
  revenue: Money;
  cost: Money;
  profit: Money;
  profitMargin: string;
  recordedAt: string;
}

export interface CreateProfitRecordRequest {
  orderId: string;
  productId: string;
  quantity: number;
  revenue: string;
  cost: string;
  seasonId?: string;
}

export interface ProfitSummaryDto {
  totalRevenue: Money;
  totalCost: Money;
  totalProfit: Money;
  averageMargin: string;
  recordCount: number;
}

export type TestCampaignStatus = 'TESTING' | 'SUCCESS' | 'FAILED' | 'CONTINUE' | 'SCALE';

export interface TestCampaign {
  id: string;
  productId: string;
  seasonId: string | null;
  name: string;
  testBudget: Money;
  testQuantity: number;
  costPerUnit: Money;
  soldQuantity: number;
  revenue: Money;
  profit: Money;
  status: TestCampaignStatus;
  startDate: string;
  endDate: string | null;
  conclusions: string | null;
}

export interface CreateTestCampaignRequest {
  productId: string;
  name: string;
  testBudget: string;
  testQuantity: number;
  costPerUnit: string;
  startDate: string;
  seasonId?: string;
}

export interface UpdateTestCampaignRequest {
  name?: string;
  testBudget?: string;
  testQuantity?: number;
  costPerUnit?: string;
  soldQuantity?: number;
  revenue?: string;
  profit?: string;
  status?: TestCampaignStatus;
  endDate?: string;
  conclusions?: string;
}

export interface RecordTestSaleRequest {
  quantity: number;
  salePrice: string;
}

export interface TestPerformanceMetrics {
  soldPercentage: number;
  profitMargin: number;
  roi: number;
  breakEven: number;
  recommendation: 'SCALE' | 'CONTINUE' | 'FAILED' | string;
}

export interface TestCampaignEvaluationDto {
  campaign: TestCampaign;
  performanceMetrics: TestPerformanceMetrics;
}
