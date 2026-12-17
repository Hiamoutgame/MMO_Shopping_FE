import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type { PaginatedResponse } from '../models/common';
import type { AdminAccountDto } from '../models/admin';
import type {
  AdminWarrantyClaim,
  AdminWarrantyClaimEnriched,
  AdminWarrantyClaimsQuery,
  CreateWarrantyClaimRequest,
  ResolveWarrantyClaimRequest,
} from '../models/warranty';

function cleanQuery<T extends object>(query: T): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value as string | number | boolean;
    }
  }
  return params;
}

function cleanBody<T extends object>(payload: T): Partial<T> {
  const body: Partial<T> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined && value !== null && value !== '') {
      (body as Record<string, unknown>)[key] = value;
    }
  }
  return body;
}

export const warrantyApi = {
  async listMyClaims(query: { page?: number; pageSize?: number } = {}): Promise<
    PaginatedResponse<AdminWarrantyClaim>
  > {
    return httpClient.get<PaginatedResponse<AdminWarrantyClaim>>(API_PATHS.WARRANTIES.LIST, {
      params: cleanQuery({ page: 1, pageSize: 50, ...query }),
    });
  },

  async getMyClaim(id: string): Promise<{ warrantyClaim: AdminWarrantyClaim }> {
    return httpClient.get<{ warrantyClaim: AdminWarrantyClaim }>(API_PATHS.WARRANTIES.DETAIL(id));
  },

  async createClaim(payload: CreateWarrantyClaimRequest): Promise<{ warrantyClaim: AdminWarrantyClaim }> {
    return httpClient.post<{ warrantyClaim: AdminWarrantyClaim }>(
      API_PATHS.WARRANTIES.CREATE,
      cleanBody(payload),
    );
  },

  async listAdminClaims(
    query: AdminWarrantyClaimsQuery = {},
  ): Promise<PaginatedResponse<AdminWarrantyClaim>> {
    return httpClient.get<PaginatedResponse<AdminWarrantyClaim>>(API_PATHS.ADMIN.CLAIMS, {
      params: cleanQuery(query),
    });
  },

  async getAdminPendingCount(): Promise<number> {
    const res = await httpClient.get<PaginatedResponse<AdminWarrantyClaim>>(
      API_PATHS.ADMIN.CLAIMS,
      { params: { status: 'REQUESTED', page: 1, pageSize: 1 } },
    );
    return res.total;
  },

  async getAdminClaim(id: string): Promise<{ warrantyClaim: AdminWarrantyClaim }> {
    return httpClient.get<{ warrantyClaim: AdminWarrantyClaim }>(API_PATHS.ADMIN.CLAIM_DETAIL(id));
  },

  async resolveAdminClaim(
    id: string,
    payload: ResolveWarrantyClaimRequest,
  ): Promise<{ warrantyClaim: { id: string; status: AdminWarrantyClaim['status'] } }> {
    return httpClient.patch<{ warrantyClaim: { id: string; status: AdminWarrantyClaim['status'] } }>(
      API_PATHS.ADMIN.CLAIM_DETAIL(id),
      cleanBody(payload),
    );
  },

  /**
   * BE bảo hành chưa trả email/tên khách (B3), tạm lấy từ GET /admin/accounts/:id.
   * Khử trùng theo accountId để tránh gọi lặp.
   */
  async enrichClaimsWithCustomers(
    claims: AdminWarrantyClaim[],
  ): Promise<AdminWarrantyClaimEnriched[]> {
    const uniqueIds = Array.from(new Set(claims.map((c) => c.accountId).filter(Boolean)));
    const accountMap = new Map<string, { email: string; name: string | null }>();

    await Promise.all(
      uniqueIds.map(async (accountId) => {
        try {
          const res = await httpClient.get<{ account: AdminAccountDto }>(
            API_PATHS.ADMIN.ACCOUNT_DETAIL(accountId),
          );
          accountMap.set(accountId, {
            email: res.account.email,
            name: res.account.name,
          });
        } catch {
          // Không chặn hiển thị danh sách khiếu nại nếu tài khoản đã xóa hoặc lỗi lẻ.
        }
      }),
    );

    return claims.map((claim) => {
      const account = accountMap.get(claim.accountId);
      return {
        ...claim,
        customerEmail: account?.email ?? null,
        customerName: account?.name ?? null,
      };
    });
  },
};
