import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type { PaginatedResponse } from '../models/common';
import type {
  AdminTicket,
  AdminTicketQuery,
  AverageCostResult,
  CostCalculationResult,
  CostTier,
  CouponProductScopeDto,
  CouponStatsDto,
  CouponUsage,
  CreateCostTierRequest,
  CreateIntegrationEndpointRequest,
  CreateProfitRecordRequest,
  CreatePurchaseBatchRequest,
  IntegrationEndpoint,
  IntegrationEndpointQuery,
  IntegrationTestResult,
  ProfitRecord,
  ProfitSummaryDto,
  PurchaseBatch,
  TicketReplyRequest,
  TicketStatus,
  UpdateCostTierRequest,
  UpdateIntegrationEndpointRequest,
  UpdatePurchaseBatchRequest,
} from '../models/admin';

function cleanObject<T extends object>(obj: T): Partial<T> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value;
    }
  }
  return cleaned as Partial<T>;
}

const INTEGRATION_DEFAULT_TIMEOUT = 10000;

// ---------------------------------------------------------------------------
// Support Tickets (Section 4.3)
// ---------------------------------------------------------------------------

export const adminSupportApi = {
  tickets(query: AdminTicketQuery = {}): Promise<PaginatedResponse<AdminTicket>> {
    return httpClient.get<PaginatedResponse<AdminTicket>>(API_PATHS.ADMIN.TICKETS, {
      params: cleanObject(query),
    });
  },

  ticket(id: string): Promise<{ ticket: AdminTicket }> {
    return httpClient.get<{ ticket: AdminTicket }>(API_PATHS.ADMIN.TICKET_DETAIL(id));
  },

  reply(id: string, payload: TicketReplyRequest): Promise<{ message: { id: string } }> {
    return httpClient.post<{ message: { id: string } }>(
      API_PATHS.ADMIN.TICKET_REPLY(id),
      cleanObject(payload),
    );
  },

  updateStatus(
    id: string,
    status: TicketStatus,
    reason?: string,
  ): Promise<{ ticket: { id: string; status: TicketStatus } }> {
    return httpClient.patch<{ ticket: { id: string; status: TicketStatus } }>(
      API_PATHS.ADMIN.TICKET_STATUS(id),
      cleanObject({ status, reason }),
    );
  },
};

// ---------------------------------------------------------------------------
// Integration Endpoints (Section 4.5)
// ---------------------------------------------------------------------------

export const adminIntegrationApi = {
  list(query: IntegrationEndpointQuery = {}): Promise<PaginatedResponse<IntegrationEndpoint>> {
    return httpClient.get<PaginatedResponse<IntegrationEndpoint>>(API_PATHS.ADMIN.INTEGRATIONS, {
      params: cleanObject(query),
    });
  },

  create(payload: CreateIntegrationEndpointRequest): Promise<{ integrationEndpoint: { id: string } }> {
    return httpClient.post<{ integrationEndpoint: { id: string } }>(
      API_PATHS.ADMIN.INTEGRATIONS,
      cleanObject(payload),
    );
  },

  detail(id: string): Promise<{ integrationEndpoint: IntegrationEndpoint }> {
    return httpClient.get<{ integrationEndpoint: IntegrationEndpoint }>(
      API_PATHS.ADMIN.INTEGRATION_DETAIL(id),
    );
  },

  update(
    id: string,
    payload: UpdateIntegrationEndpointRequest,
  ): Promise<{ integrationEndpoint: { id: string } }> {
    return httpClient.patch<{ integrationEndpoint: { id: string } }>(
      API_PATHS.ADMIN.INTEGRATION_DETAIL(id),
      cleanObject(payload),
    );
  },

  remove(id: string): Promise<{ deleted: boolean }> {
    return httpClient.delete<{ deleted: boolean }>(API_PATHS.ADMIN.INTEGRATION_DETAIL(id));
  },

  rotateCredentials(
    id: string,
    credentials: Record<string, unknown>,
  ): Promise<{ integrationEndpoint: { id: string; secretKeyVersion: number } }> {
    return httpClient.post<{ integrationEndpoint: { id: string; secretKeyVersion: number } }>(
      API_PATHS.ADMIN.INTEGRATION_ROTATE_CREDENTIALS(id),
      { credentials },
    );
  },

  test(
    id: string,
    samplePayload?: Record<string, unknown>,
    timeoutMs?: number,
  ): Promise<{ testResult: IntegrationTestResult }> {
    const requestTimeout = Math.max(INTEGRATION_DEFAULT_TIMEOUT, (timeoutMs ?? 0) + 3000);
    return httpClient.post<{ testResult: IntegrationTestResult }>(
      API_PATHS.ADMIN.INTEGRATION_TEST(id),
      samplePayload ? { samplePayload } : {},
      { timeout: requestTimeout },
    );
  },
};

// ---------------------------------------------------------------------------
// Coupon Scope & Stats (Section 4.6)
// ---------------------------------------------------------------------------

export const adminCouponApi = {
  stats(voucherId: string): Promise<CouponStatsDto> {
    return httpClient.get<CouponStatsDto>(API_PATHS.COUPONS.STATS(voucherId));
  },

  usage(query: { voucherId?: string; accountId?: string } = {}): Promise<CouponUsage[]> {
    return httpClient.get<CouponUsage[]>(API_PATHS.COUPONS.USAGE, {
      params: cleanObject(query),
    });
  },

  products(voucherId: string): Promise<CouponProductScopeDto[]> {
    return httpClient.get<CouponProductScopeDto[]>(API_PATHS.COUPONS.PRODUCTS(voucherId));
  },

  setProducts(voucherId: string, productIds: string[]): Promise<{ updated: boolean }> {
    return httpClient.patch<{ updated: boolean }>(API_PATHS.COUPONS.PRODUCTS(voucherId), {
      productIds,
    });
  },
};

// ---------------------------------------------------------------------------
// Purchase & Cost Tiers (Section 4.9)
// ---------------------------------------------------------------------------

export const adminPurchaseApi = {
  createBatch(payload: CreatePurchaseBatchRequest): Promise<PurchaseBatch> {
    return httpClient.postRaw<PurchaseBatch>(API_PATHS.PURCHASE.BATCHES, cleanObject(payload));
  },

  batches(query: { productId?: string } = {}): Promise<PurchaseBatch[]> {
    return httpClient.getRaw<PurchaseBatch[]>(API_PATHS.PURCHASE.BATCHES, {
      params: cleanObject(query),
    });
  },

  batch(id: string): Promise<PurchaseBatch> {
    return httpClient.getRaw<PurchaseBatch>(API_PATHS.PURCHASE.BATCH_DETAIL(id));
  },

  updateBatch(id: string, payload: UpdatePurchaseBatchRequest): Promise<PurchaseBatch> {
    return httpClient.patchRaw<PurchaseBatch>(
      API_PATHS.PURCHASE.BATCH_DETAIL(id),
      cleanObject(payload),
    );
  },

  removeBatch(id: string): Promise<void> {
    return httpClient.deleteRaw<void>(API_PATHS.PURCHASE.BATCH_DETAIL(id));
  },

  createCostTier(payload: CreateCostTierRequest): Promise<CostTier> {
    return httpClient.postRaw<CostTier>(API_PATHS.PURCHASE.COST_TIERS, cleanObject(payload));
  },

  costTiers(query: { productId?: string } = {}): Promise<CostTier[]> {
    return httpClient.getRaw<CostTier[]>(API_PATHS.PURCHASE.COST_TIERS, {
      params: cleanObject(query),
    });
  },

  costTier(id: string): Promise<CostTier> {
    return httpClient.getRaw<CostTier>(API_PATHS.PURCHASE.COST_TIER_DETAIL(id));
  },

  updateCostTier(id: string, payload: UpdateCostTierRequest): Promise<CostTier> {
    return httpClient.patchRaw<CostTier>(
      API_PATHS.PURCHASE.COST_TIER_DETAIL(id),
      cleanObject(payload),
    );
  },

  removeCostTier(id: string): Promise<void> {
    return httpClient.deleteRaw<void>(API_PATHS.PURCHASE.COST_TIER_DETAIL(id));
  },

  calculateCost(query: { productId: string; quantity: number }): Promise<CostCalculationResult> {
    return httpClient.getRaw<CostCalculationResult>(API_PATHS.PURCHASE.COST_CALCULATIONS, {
      params: query,
    });
  },

  averageCost(productId: string): Promise<AverageCostResult> {
    return httpClient.getRaw<AverageCostResult>(API_PATHS.PURCHASE.AVERAGE_COST(productId));
  },
};

// ---------------------------------------------------------------------------
// Analytics: Profit (Section 4.10)
// ---------------------------------------------------------------------------

export const adminAnalyticsApi = {
  createProfitRecord(payload: CreateProfitRecordRequest): Promise<ProfitRecord> {
    return httpClient.post<ProfitRecord>(
      API_PATHS.ANALYTICS.PROFIT_RECORDS,
      cleanObject(payload),
    );
  },

  profitRecords(query: { productId?: string } = {}): Promise<ProfitRecord[]> {
    return httpClient.get<ProfitRecord[]>(API_PATHS.ANALYTICS.PROFIT_RECORDS, {
      params: cleanObject(query),
    });
  },

  profitSummary(query: { startDate?: string; endDate?: string } = {}): Promise<ProfitSummaryDto> {
    return httpClient.get<ProfitSummaryDto>(API_PATHS.ANALYTICS.PROFIT_SUMMARY, {
      params: cleanObject(query),
    });
  },
};
