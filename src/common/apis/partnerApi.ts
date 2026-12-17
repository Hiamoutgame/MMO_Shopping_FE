import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type { PaginatedResponse } from '../models/common';
import type {
  CreatePartnerApiKeyRequest,
  CreatePartnerApiKeyResponse,
  MyPartnerAccessDto,
  MyPartnerApiKeyDto,
  MyPartnerLogsQuery,
  MyPartnerOrdersQuery,
  PartnerOpenApiSpec,
  PartnerOrderDto,
  PartnerRequestLogDto,
  RevokePartnerApiKeyResponse,
  RotatePartnerApiKeyResponse,
} from '../models/partner';

function toParams(query: object): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params[key] = value as string | number | boolean;
    }
  }
  return params;
}

export const mePartnerApi = {
  getAccess(): Promise<{ access: MyPartnerAccessDto }> {
    return httpClient.get<{ access: MyPartnerAccessDto }>(API_PATHS.ME_PARTNER.ACCESS);
  },

  updateIpWhitelist(ipWhitelist: string[]): Promise<{ access: MyPartnerAccessDto }> {
    return httpClient.patch<{ access: MyPartnerAccessDto }>(
      API_PATHS.ME_PARTNER.IP_WHITELIST,
      { ipWhitelist },
    );
  },

  listKeys(): Promise<{ items: MyPartnerApiKeyDto[] }> {
    return httpClient.get<{ items: MyPartnerApiKeyDto[] }>(API_PATHS.ME_PARTNER.API_KEYS);
  },

  createKey(payload: CreatePartnerApiKeyRequest): Promise<CreatePartnerApiKeyResponse> {
    return httpClient.post<CreatePartnerApiKeyResponse>(API_PATHS.ME_PARTNER.API_KEYS, {
      name: payload.name.trim(),
      ...(payload.scopes !== undefined ? { scopes: payload.scopes } : {}),
      ...(payload.expiresAt ? { expiresAt: payload.expiresAt } : {}),
    });
  },

  rotateKey(id: string): Promise<RotatePartnerApiKeyResponse> {
    return httpClient.post<RotatePartnerApiKeyResponse>(API_PATHS.ME_PARTNER.ROTATE_API_KEY(id));
  },

  revokeKey(id: string): Promise<RevokePartnerApiKeyResponse> {
    return httpClient.delete<RevokePartnerApiKeyResponse>(API_PATHS.ME_PARTNER.REVOKE_API_KEY(id));
  },

  listOrders(query: MyPartnerOrdersQuery = {}): Promise<PaginatedResponse<PartnerOrderDto>> {
    return httpClient.get<PaginatedResponse<PartnerOrderDto>>(API_PATHS.ME_PARTNER.ORDERS, {
      params: toParams(query),
    });
  },

  listLogs(query: MyPartnerLogsQuery = {}): Promise<PaginatedResponse<PartnerRequestLogDto>> {
    return httpClient.get<PaginatedResponse<PartnerRequestLogDto>>(API_PATHS.ME_PARTNER.LOGS, {
      params: toParams(query),
    });
  },

  getDocs(): Promise<PartnerOpenApiSpec> {
    return httpClient.get<PartnerOpenApiSpec>(API_PATHS.PARTNER.DOCS);
  },
};
