import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type { PaginatedResponse } from '../models/common';
import type {
  AdminTicket,
  AdminTicketQuery,
  AverageCostResult,
  CostCalculationResult,
  CostTier,
  CouponPackageScopeDto,
  CouponProductScopeDto,
  CouponSeasonScopeDto,
  CouponStatsDto,
  CouponUsage,
  CreateCostTierRequest,
  CreateIntegrationEndpointRequest,
  CreatePackageRequest,
  CreateProfitRecordRequest,
  CreatePurchaseBatchRequest,
  CreateSeasonRequest,
  CreateTestCampaignRequest,
  IntegrationEndpoint,
  IntegrationEndpointQuery,
  IntegrationTestResult,
  Package,
  PackageProductInput,
  ProfitRecord,
  ProfitSummaryDto,
  PurchaseBatch,
  RecordTestSaleRequest,
  Season,
  TestCampaign,
  TestCampaignEvaluationDto,
  TicketReplyRequest,
  TicketStatus,
  UpdateCostTierRequest,
  UpdateIntegrationEndpointRequest,
  UpdatePackageRequest,
  UpdatePurchaseBatchRequest,
  UpdateSeasonRequest,
  UpdateTestCampaignRequest,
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
  ): Promise<{ ticket: { id: string; status: TicketStatus } }> {
    return httpClient.patch<{ ticket: { id: string; status: TicketStatus } }>(
      API_PATHS.ADMIN.TICKET_STATUS(id),
      { status },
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
    return httpClient.getRaw<CouponStatsDto>(API_PATHS.COUPONS.STATS(voucherId));
  },

  usage(query: { voucherId?: string; accountId?: string } = {}): Promise<CouponUsage[]> {
    return httpClient.getRaw<CouponUsage[]>(API_PATHS.COUPONS.USAGE, {
      params: cleanObject(query),
    });
  },

  products(voucherId: string): Promise<CouponProductScopeDto[]> {
    return httpClient.getRaw<CouponProductScopeDto[]>(API_PATHS.COUPONS.PRODUCTS(voucherId));
  },

  setProducts(voucherId: string, productIds: string[]): Promise<void> {
    return httpClient.patchRaw<void>(API_PATHS.COUPONS.PRODUCTS(voucherId), { productIds });
  },

  seasons(voucherId: string): Promise<CouponSeasonScopeDto[]> {
    return httpClient.getRaw<CouponSeasonScopeDto[]>(API_PATHS.COUPONS.SEASONS(voucherId));
  },

  setSeasons(voucherId: string, seasonIds: string[]): Promise<void> {
    return httpClient.patchRaw<void>(API_PATHS.COUPONS.SEASONS(voucherId), { seasonIds });
  },

  packages(voucherId: string): Promise<CouponPackageScopeDto[]> {
    return httpClient.getRaw<CouponPackageScopeDto[]>(API_PATHS.COUPONS.PACKAGES(voucherId));
  },

  setPackages(voucherId: string, packageIds: string[]): Promise<void> {
    return httpClient.patchRaw<void>(API_PATHS.COUPONS.PACKAGES(voucherId), { packageIds });
  },
};

// ---------------------------------------------------------------------------
// Seasons (Section 4.7)
// ---------------------------------------------------------------------------

export const adminSeasonApi = {
  list(): Promise<Season[]> {
    return httpClient.get<Season[]>(API_PATHS.SEASONS.LIST);
  },

  detail(id: string): Promise<Season> {
    return httpClient.get<Season>(API_PATHS.SEASONS.DETAIL(id));
  },

  create(payload: CreateSeasonRequest): Promise<Season> {
    return httpClient.postRaw<Season>(API_PATHS.SEASONS.LIST, cleanObject(payload));
  },

  update(id: string, payload: UpdateSeasonRequest): Promise<Season> {
    return httpClient.patchRaw<Season>(API_PATHS.SEASONS.DETAIL(id), cleanObject(payload));
  },

  activate(id: string): Promise<Season> {
    return httpClient.postRaw<Season>(API_PATHS.SEASONS.ACTIVATE(id));
  },

  pause(id: string): Promise<Season> {
    return httpClient.postRaw<Season>(API_PATHS.SEASONS.PAUSE(id));
  },

  end(id: string): Promise<Season> {
    return httpClient.postRaw<Season>(API_PATHS.SEASONS.END(id));
  },

  archive(id: string): Promise<Season> {
    return httpClient.postRaw<Season>(API_PATHS.SEASONS.ARCHIVE(id));
  },

  remove(id: string): Promise<void> {
    return httpClient.deleteRaw<void>(API_PATHS.SEASONS.DETAIL(id));
  },
};

// ---------------------------------------------------------------------------
// Packages (Section 4.8)
// ---------------------------------------------------------------------------

export const adminPackageApi = {
  list(): Promise<Package[]> {
    return httpClient.get<Package[]>(API_PATHS.PACKAGES.LIST);
  },

  detail(id: string): Promise<Package> {
    return httpClient.get<Package>(API_PATHS.PACKAGES.DETAIL(id));
  },

  create(payload: CreatePackageRequest): Promise<Package> {
    return httpClient.postRaw<Package>(API_PATHS.PACKAGES.LIST, cleanObject(payload));
  },

  update(id: string, payload: UpdatePackageRequest): Promise<Package> {
    return httpClient.patchRaw<Package>(API_PATHS.PACKAGES.DETAIL(id), cleanObject(payload));
  },

  setProducts(id: string, products: PackageProductInput[]): Promise<Package> {
    return httpClient.patchRaw<Package>(API_PATHS.PACKAGES.PRODUCTS(id), products);
  },

  activate(id: string): Promise<Package> {
    return httpClient.postRaw<Package>(API_PATHS.PACKAGES.ACTIVATE(id));
  },

  deactivate(id: string): Promise<Package> {
    return httpClient.postRaw<Package>(API_PATHS.PACKAGES.DEACTIVATE(id));
  },

  remove(id: string): Promise<void> {
    return httpClient.deleteRaw<void>(API_PATHS.PACKAGES.DETAIL(id));
  },
};

// ---------------------------------------------------------------------------
// Purchase & Cost Tiers (Section 4.9)
// ---------------------------------------------------------------------------

export const adminPurchaseApi = {
  createBatch(payload: CreatePurchaseBatchRequest): Promise<PurchaseBatch> {
    return httpClient.postRaw<PurchaseBatch>(API_PATHS.PURCHASE.BATCHES, cleanObject(payload));
  },

  batches(query: { productId?: string; seasonId?: string } = {}): Promise<PurchaseBatch[]> {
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
// Analytics: Profit & Test Campaigns (Section 4.10, 4.11)
// ---------------------------------------------------------------------------

export const adminAnalyticsApi = {
  createProfitRecord(payload: CreateProfitRecordRequest): Promise<ProfitRecord> {
    return httpClient.postRaw<ProfitRecord>(
      API_PATHS.ANALYTICS.PROFIT_RECORDS,
      cleanObject(payload),
    );
  },

  profitRecords(query: { productId?: string; seasonId?: string } = {}): Promise<ProfitRecord[]> {
    return httpClient.getRaw<ProfitRecord[]>(API_PATHS.ANALYTICS.PROFIT_RECORDS, {
      params: cleanObject(query),
    });
  },

  profitSummary(query: { startDate?: string; endDate?: string } = {}): Promise<ProfitSummaryDto> {
    return httpClient.getRaw<ProfitSummaryDto>(API_PATHS.ANALYTICS.PROFIT_SUMMARY, {
      params: cleanObject(query),
    });
  },

  createTest(payload: CreateTestCampaignRequest): Promise<TestCampaign> {
    return httpClient.postRaw<TestCampaign>(
      API_PATHS.ANALYTICS.TEST_CAMPAIGNS,
      cleanObject(payload),
    );
  },

  tests(query: { productId?: string } = {}): Promise<TestCampaign[]> {
    return httpClient.getRaw<TestCampaign[]>(API_PATHS.ANALYTICS.TEST_CAMPAIGNS, {
      params: cleanObject(query),
    });
  },

  test(id: string): Promise<TestCampaign> {
    return httpClient.getRaw<TestCampaign>(API_PATHS.ANALYTICS.TEST_CAMPAIGN_DETAIL(id));
  },

  updateTest(id: string, payload: UpdateTestCampaignRequest): Promise<TestCampaign> {
    return httpClient.patchRaw<TestCampaign>(
      API_PATHS.ANALYTICS.TEST_CAMPAIGN_DETAIL(id),
      cleanObject(payload),
    );
  },

  recordTestSale(id: string, payload: RecordTestSaleRequest): Promise<TestCampaign> {
    return httpClient.postRaw<TestCampaign>(
      API_PATHS.ANALYTICS.TEST_CAMPAIGN_SALES(id),
      cleanObject(payload),
    );
  },

  evaluateTest(id: string): Promise<TestCampaignEvaluationDto> {
    return httpClient.getRaw<TestCampaignEvaluationDto>(
      API_PATHS.ANALYTICS.TEST_CAMPAIGN_EVALUATION(id),
    );
  },

  markTestSuccess(id: string, conclusions?: string): Promise<TestCampaign> {
    return httpClient.postRaw<TestCampaign>(
      API_PATHS.ANALYTICS.TEST_CAMPAIGN_MARK_SUCCESS(id),
      conclusions ? { conclusions } : {},
    );
  },

  markTestFailed(id: string, conclusions?: string): Promise<TestCampaign> {
    return httpClient.postRaw<TestCampaign>(
      API_PATHS.ANALYTICS.TEST_CAMPAIGN_MARK_FAILED(id),
      conclusions ? { conclusions } : {},
    );
  },

  markTestScale(id: string, conclusions?: string): Promise<TestCampaign> {
    return httpClient.postRaw<TestCampaign>(
      API_PATHS.ANALYTICS.TEST_CAMPAIGN_MARK_SCALE(id),
      conclusions ? { conclusions } : {},
    );
  },

  removeTest(id: string): Promise<void> {
    return httpClient.deleteRaw<void>(API_PATHS.ANALYTICS.TEST_CAMPAIGN_DETAIL(id));
  },
};
