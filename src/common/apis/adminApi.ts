import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type {
  ActivityLog,
  ActivityLogQuery,
  AdjustBalanceRequest,
  AdminAccountDto,
  AdminAccountQuery,
  AdminCategoryDto,
  AdminCategoryQuery,
  AdminInventoryItemDto,
  AdminInventoryQuery,
  AdminLedger,
  AdminOrderDto,
  AdminOrderQuery,
  AdminPagedQuery,
  AdminPaymentQuery,
  AdminPaymentTransactionDto,
  AdminProductDto,
  AdminProductQuery,
  AdminRoleDto,
  AdminVoucherDto,
  AdminWalletLedgerDto,
  AdminWalletLedgerQuery,
  AdminPaymentEventDto,
  AdminPaymentEventQuery,
  CreditOwnWalletRequest,
  ResolvePaymentEventRequest,
  SepaySyncResult,
  WalletReconciliationReport,
  AuditLogDto,
  AuditLogQuery,
  CreateAccountRequest,
  CreateInventoryImportPresetRequest,
  CreateInventoryItemRequest,
  CreateProductRequest,
  CreateVariantRequest,
  CreateVoucherRequest,
  DashboardOverviewDto,
  InventoryBulkImportRequest,
  InventoryBulkImportResponse,
  InventoryImportPreset,
  InventoryImportPresetQuery,
  InventoryImportPreviewRequest,
  InventoryImportPreviewResponse,
  OrderStatus,
  ReportSummaryDto,
  UpdateAccountRequest,
  UpdateInventoryImportPresetRequest,
  UpdateInventoryItemRequest,
  UpdateProductRequest,
  UpdateVariantRequest,
  UpdateVoucherRequest,
} from '../models/admin';
import type {
  AdminPartnerAccessDto,
  AdminPartnerAccessQuery,
  AdminPartnerKeyDto,
  AdminPartnerKeysQuery,
  AdminPartnerLogsQuery,
  AdminPartnerReportDto,
  AdminPartnerReportQuery,
  PartnerRequestLogDto,
  RevokePartnerKeyRequest,
  UpdatePartnerAccessRequest,
} from '../models/partner';
import type { PaginatedResponse } from '../models/common';

function toParams(query: object): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value as string | number | boolean;
    }
  }
  return params;
}

// ---------------------------------------------------------------------------
// System
// ---------------------------------------------------------------------------

export const adminSystemApi = {
  dashboardOverview(): Promise<{ overview: DashboardOverviewDto }> {
    return httpClient.get<{ overview: DashboardOverviewDto }>(
      API_PATHS.ADMIN.DASHBOARD_OVERVIEW,
    );
  },

  reportsSummary(query: { from?: string; to?: string; timezone?: string } = {}): Promise<{
    summaryReport: ReportSummaryDto;
  }> {
    return httpClient.get<{ summaryReport: ReportSummaryDto }>(
      API_PATHS.ADMIN.REPORTS_SUMMARY,
      { params: toParams(query) },
    );
  },

  auditLogs(query: AuditLogQuery = {}): Promise<PaginatedResponse<AuditLogDto>> {
    return httpClient.get<PaginatedResponse<AuditLogDto>>(API_PATHS.ADMIN.AUDIT_LOGS, {
      params: toParams(query),
    });
  },
};

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------

export const adminIdentityApi = {
  accounts(query: AdminAccountQuery = {}): Promise<PaginatedResponse<AdminAccountDto>> {
    return httpClient.get<PaginatedResponse<AdminAccountDto>>(API_PATHS.ADMIN.ACCOUNTS, {
      params: toParams(query),
    });
  },

  account(id: string): Promise<{ account: AdminAccountDto }> {
    return httpClient.get<{ account: AdminAccountDto }>(API_PATHS.ADMIN.ACCOUNT_DETAIL(id));
  },

  createAccount(payload: CreateAccountRequest): Promise<{ account: { id: string } }> {
    return httpClient.post<{ account: { id: string } }>(API_PATHS.ADMIN.ACCOUNTS, payload);
  },

  updateAccount(id: string, payload: UpdateAccountRequest): Promise<{ account: { id: string } }> {
    return httpClient.patch<{ account: { id: string } }>(
      API_PATHS.ADMIN.ACCOUNT_DETAIL(id),
      payload,
    );
  },

  deleteAccount(id: string): Promise<{ deletedAt: string }> {
    return httpClient.delete<{ deletedAt: string }>(API_PATHS.ADMIN.ACCOUNT_DETAIL(id));
  },

  roles(): Promise<{ roles: AdminRoleDto[] }> {
    return httpClient.get<{ roles: AdminRoleDto[] }>(API_PATHS.ADMIN.ROLES);
  },

  revokeSessions(id: string): Promise<{ revokedCount: number }> {
    return httpClient.post<{ revokedCount: number }>(API_PATHS.ADMIN.ACCOUNT_REVOKE_SESSIONS(id));
  },

  activityLogs(query: ActivityLogQuery = {}): Promise<PaginatedResponse<ActivityLog>> {
    return httpClient.get<PaginatedResponse<ActivityLog>>(API_PATHS.ADMIN.ACTIVITY_LOGS, {
      params: toParams(query),
    });
  },
};

// ---------------------------------------------------------------------------
// Catalog
// ---------------------------------------------------------------------------

export const adminCatalogApi = {
  uploadImage(file: File): Promise<{ url: string }> {
    const data = new FormData();
    data.append('file', file);
    return httpClient.post(API_PATHS.ADMIN.PRODUCT_IMAGES, data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  categories(query: AdminCategoryQuery = {}): Promise<PaginatedResponse<AdminCategoryDto>> {
    return httpClient.get<PaginatedResponse<AdminCategoryDto>>(API_PATHS.ADMIN.CATEGORIES, {
      params: toParams(query),
    });
  },

  category(id: string): Promise<{ category: AdminCategoryDto }> {
    return httpClient.get<{ category: AdminCategoryDto }>(API_PATHS.ADMIN.CATEGORY_DETAIL(id));
  },

  products(query: AdminProductQuery = {}): Promise<PaginatedResponse<AdminProductDto>> {
    return httpClient.get<PaginatedResponse<AdminProductDto>>(API_PATHS.ADMIN.PRODUCTS, {
      params: toParams(query),
    });
  },

  product(id: string): Promise<{ product: AdminProductDto }> {
    return httpClient.get<{ product: AdminProductDto }>(API_PATHS.ADMIN.PRODUCT_DETAIL(id));
  },

  createProduct(payload: CreateProductRequest): Promise<{ product: AdminProductDto }> {
    return httpClient.post<{ product: AdminProductDto }>(API_PATHS.ADMIN.PRODUCTS, payload);
  },

  updateProduct(id: string, payload: UpdateProductRequest): Promise<{ product: AdminProductDto }> {
    return httpClient.patch<{ product: AdminProductDto }>(
      API_PATHS.ADMIN.PRODUCT_DETAIL(id),
      payload,
    );
  },

  deleteProduct(id: string): Promise<{ deletedAt: string }> {
    return httpClient.delete<{ deletedAt: string }>(API_PATHS.ADMIN.PRODUCT_DETAIL(id));
  },

  createVariant(productId: string, payload: CreateVariantRequest): Promise<{ variant: AdminProductDto['variants'][number] }> {
    return httpClient.post<{ variant: AdminProductDto['variants'][number] }>(
      API_PATHS.ADMIN.PRODUCT_VARIANTS(productId),
      payload,
    );
  },

  updateVariant(id: string, payload: UpdateVariantRequest): Promise<{ variant: AdminProductDto['variants'][number] }> {
    return httpClient.patch<{ variant: AdminProductDto['variants'][number] }>(
      API_PATHS.ADMIN.VARIANT_DETAIL(id),
      payload,
    );
  },

  deleteVariant(id: string): Promise<{ deletedAt: string }> {
    return httpClient.delete<{ deletedAt: string }>(API_PATHS.ADMIN.VARIANT_DETAIL(id));
  },
};

// ---------------------------------------------------------------------------
// Inventory
// ---------------------------------------------------------------------------

export const adminInventoryApi = {
  items(query: AdminInventoryQuery = {}): Promise<PaginatedResponse<AdminInventoryItemDto>> {
    return httpClient.get<PaginatedResponse<AdminInventoryItemDto>>(
      API_PATHS.ADMIN.INVENTORY_ITEMS,
      { params: toParams(query) },
    );
  },

  item(id: string): Promise<AdminInventoryItemDto> {
    return httpClient.get<AdminInventoryItemDto>(API_PATHS.ADMIN.INVENTORY_ITEM_DETAIL(id));
  },

  create(payload: CreateInventoryItemRequest): Promise<{ inventoryItem: AdminInventoryItemDto }> {
    return httpClient.post<{ inventoryItem: AdminInventoryItemDto }>(
      API_PATHS.ADMIN.INVENTORY_ITEMS,
      payload,
    );
  },

  update(id: string, payload: UpdateInventoryItemRequest): Promise<{ inventoryItem: AdminInventoryItemDto }> {
    return httpClient.patch<{ inventoryItem: AdminInventoryItemDto }>(
      API_PATHS.ADMIN.INVENTORY_ITEM_DETAIL(id),
      payload,
    );
  },

  importPresets(
    query: InventoryImportPresetQuery = {},
  ): Promise<PaginatedResponse<InventoryImportPreset>> {
    return httpClient.get<PaginatedResponse<InventoryImportPreset>>(
      API_PATHS.ADMIN.INVENTORY_IMPORT_PRESETS,
      { params: toParams(query) },
    );
  },

  createImportPreset(
    payload: CreateInventoryImportPresetRequest,
  ): Promise<{ preset: InventoryImportPreset }> {
    return httpClient.post<{ preset: InventoryImportPreset }>(
      API_PATHS.ADMIN.INVENTORY_IMPORT_PRESETS,
      payload,
    );
  },

  updateImportPreset(
    id: string,
    payload: UpdateInventoryImportPresetRequest,
  ): Promise<{ preset: InventoryImportPreset }> {
    return httpClient.patch<{ preset: InventoryImportPreset }>(
      API_PATHS.ADMIN.INVENTORY_IMPORT_PRESET_DETAIL(id),
      payload,
    );
  },

  deleteImportPreset(id: string): Promise<{ deleted: boolean }> {
    return httpClient.delete<{ deleted: boolean }>(
      API_PATHS.ADMIN.INVENTORY_IMPORT_PRESET_DETAIL(id),
    );
  },

  previewImport(payload: InventoryImportPreviewRequest): Promise<InventoryImportPreviewResponse> {
    return httpClient.post<InventoryImportPreviewResponse>(
      API_PATHS.ADMIN.INVENTORY_IMPORT_PREVIEW,
      payload,
    );
  },

  bulkImport(
    payload: InventoryBulkImportRequest,
    idempotencyKey: string,
  ): Promise<InventoryBulkImportResponse> {
    return httpClient.post<InventoryBulkImportResponse>(API_PATHS.ADMIN.INVENTORY_IMPORT, payload, {
      idempotencyKey,
    });
  },
};

// ---------------------------------------------------------------------------
// Commerce
// ---------------------------------------------------------------------------

export const adminCommerceApi = {
  orders(query: AdminOrderQuery = {}): Promise<PaginatedResponse<AdminOrderDto>> {
    return httpClient.get<PaginatedResponse<AdminOrderDto>>(API_PATHS.ADMIN.ORDERS, {
      params: toParams(query),
    });
  },

  order(id: string): Promise<{ order: AdminOrderDto }> {
    return httpClient.get<{ order: AdminOrderDto }>(API_PATHS.ADMIN.ORDER_DETAIL(id));
  },

  updateOrderStatus(id: string, status: OrderStatus): Promise<{ order: AdminOrderDto }> {
    return httpClient.patch<{ order: AdminOrderDto }>(API_PATHS.ADMIN.ORDER_STATUS(id), { status });
  },

  /** Records a refund the admin already sent by bank transfer. */
  refundOrder(
    id: string,
    payload: { amount?: string; reason: string; bankReference: string },
  ): Promise<{ order: AdminOrderDto }> {
    return httpClient.post<{ order: AdminOrderDto }>(API_PATHS.ADMIN.ORDER_REFUND(id), payload, {
      idempotencyKey: crypto.randomUUID(),
    });
  },

  vouchers(query: AdminPagedQuery = {}): Promise<PaginatedResponse<AdminVoucherDto>> {
    return httpClient.get<PaginatedResponse<AdminVoucherDto>>(API_PATHS.ADMIN.VOUCHERS, {
      params: toParams(query),
    });
  },

  createVoucher(payload: CreateVoucherRequest): Promise<{ voucher: AdminVoucherDto }> {
    return httpClient.post<{ voucher: AdminVoucherDto }>(API_PATHS.ADMIN.VOUCHERS, payload);
  },

  voucher(id: string): Promise<{ voucher: AdminVoucherDto }> {
    return httpClient.get<{ voucher: AdminVoucherDto }>(API_PATHS.ADMIN.VOUCHER_DETAIL(id));
  },

  updateVoucher(id: string, payload: UpdateVoucherRequest): Promise<{ voucher: AdminVoucherDto }> {
    return httpClient.patch<{ voucher: AdminVoucherDto }>(
      API_PATHS.ADMIN.VOUCHER_DETAIL(id),
      payload,
    );
  },

  deleteVoucher(id: string): Promise<{ deleted: boolean }> {
    return httpClient.delete<{ deleted: boolean }>(API_PATHS.ADMIN.VOUCHER_DETAIL(id));
  },
};

// ---------------------------------------------------------------------------
// Finance
// ---------------------------------------------------------------------------

export const adminFinanceApi = {
  paymentTransactions(query: AdminPaymentQuery = {}): Promise<
    PaginatedResponse<AdminPaymentTransactionDto>
  > {
    return httpClient.get<PaginatedResponse<AdminPaymentTransactionDto>>(
      API_PATHS.ADMIN.PAYMENT_TRANSACTIONS,
      { params: toParams(query) },
    );
  },

  paymentTransaction(id: string): Promise<{ paymentTransaction: AdminPaymentTransactionDto }> {
    return httpClient.get<{ paymentTransaction: AdminPaymentTransactionDto }>(
      API_PATHS.ADMIN.PAYMENT_TRANSACTION_DETAIL(id),
    );
  },

  walletLedgers(query: AdminWalletLedgerQuery = {}): Promise<
    PaginatedResponse<AdminWalletLedgerDto>
  > {
    return httpClient.get<PaginatedResponse<AdminWalletLedgerDto>>(
      API_PATHS.ADMIN.WALLET_LEDGERS,
      { params: toParams(query) },
    );
  },

  paymentEvents(query: AdminPaymentEventQuery = {}): Promise<PaginatedResponse<AdminPaymentEventDto>> {
    return httpClient.get<PaginatedResponse<AdminPaymentEventDto>>(API_PATHS.ADMIN.PAYMENT_EVENTS, {
      params: toParams(query),
    });
  },

  paymentEvent(id: string): Promise<{ event: AdminPaymentEventDto }> {
    return httpClient.get<{ event: AdminPaymentEventDto }>(API_PATHS.ADMIN.PAYMENT_EVENT_DETAIL(id));
  },

  resolvePaymentEvent(
    id: string,
    payload: ResolvePaymentEventRequest,
  ): Promise<{ event: AdminPaymentEventDto }> {
    return httpClient.post<{ event: AdminPaymentEventDto }>(
      API_PATHS.ADMIN.PAYMENT_EVENT_RESOLVE(id),
      payload,
    );
  },

  syncSepay(sinceHours = 24): Promise<SepaySyncResult> {
    return httpClient.post<SepaySyncResult>(API_PATHS.ADMIN.SEPAY_SYNC, { sinceHours });
  },

  reconciliation(): Promise<WalletReconciliationReport> {
    return httpClient.get<WalletReconciliationReport>(API_PATHS.ADMIN.WALLET_RECONCILIATION);
  },

  adjustBalance(
    id: string,
    payload: AdjustBalanceRequest,
    idempotencyKey: string,
  ): Promise<{ walletTransaction: AdminLedger }> {
    return httpClient.post<{ walletTransaction: AdminLedger }>(
      API_PATHS.ADMIN.ACCOUNT_BALANCE_ADJUSTMENTS(id),
      payload,
      { idempotencyKey },
    );
  },

  creditOwnWallet(
    payload: CreditOwnWalletRequest,
    idempotencyKey: string,
  ): Promise<{ walletTransaction: AdminLedger }> {
    return httpClient.post<{ walletTransaction: AdminLedger }>(
      API_PATHS.ADMIN.WALLET_CREDIT,
      payload,
      { idempotencyKey },
    );
  },
};

// ---------------------------------------------------------------------------
// Partner API V1 Oversight
// ---------------------------------------------------------------------------

export const adminPartnerApi = {
  partners(query: AdminPartnerAccessQuery = {}): Promise<PaginatedResponse<AdminPartnerAccessDto>> {
    return httpClient.get<PaginatedResponse<AdminPartnerAccessDto>>(API_PATHS.ADMIN.PARTNERS, {
      params: toParams(query),
    });
  },

  updateAccess(
    accountId: string,
    payload: UpdatePartnerAccessRequest,
  ): Promise<{ access: AdminPartnerAccessDto }> {
    return httpClient.request<{ access: AdminPartnerAccessDto }>({
      method: 'PUT',
      url: API_PATHS.ADMIN.PARTNER_ACCESS(accountId),
      data: payload,
    });
  },

  keys(query: AdminPartnerKeysQuery = {}): Promise<PaginatedResponse<AdminPartnerKeyDto>> {
    return httpClient.get<PaginatedResponse<AdminPartnerKeyDto>>(API_PATHS.ADMIN.PARTNER_KEYS, {
      params: toParams(query),
    });
  },

  revokeKey(
    id: string,
    payload: RevokePartnerKeyRequest = {},
  ): Promise<{ key: AdminPartnerKeyDto }> {
    return httpClient.post<{ key: AdminPartnerKeyDto }>(
      API_PATHS.ADMIN.PARTNER_KEY_REVOKE(id),
      toParams(payload),
    );
  },

  logs(query: AdminPartnerLogsQuery = {}): Promise<PaginatedResponse<PartnerRequestLogDto>> {
    return httpClient.get<PaginatedResponse<PartnerRequestLogDto>>(API_PATHS.ADMIN.PARTNER_LOGS, {
      params: toParams(query),
    });
  },

  report(query: AdminPartnerReportQuery = {}): Promise<AdminPartnerReportDto> {
    return httpClient.get<AdminPartnerReportDto>(API_PATHS.ADMIN.PARTNER_REPORT, {
      params: toParams(query),
    });
  },
};

export {
  adminSupportApi,
  adminIntegrationApi,
  adminCouponApi,
  adminPurchaseApi,
  adminAnalyticsApi,
} from './adminExtendedApi';
