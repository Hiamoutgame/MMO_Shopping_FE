import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type {
  CategoryDto,
  ListingDetailDto,
  ListingItemDto,
  ListingQuery,
  ProductDetailDto,
  ProductListItemDto,
  ProductListQuery,
} from '../models/catalog';
import type { ApiError, PaginatedResponse } from '../models/common';

export interface CatalogRequestOptions {
  force?: boolean;
}

const CATEGORIES_TTL_MS = 60_000;
const PRODUCTS_TTL_MS = 30_000;
const OFFLINE_COOLDOWN_MS = 8_000;

const inFlightRequests = new Map<string, Promise<unknown>>();
const responseCache = new Map<string, { expiresAt: number; data: unknown }>();
let offlineCooldownUntil = 0;

function isNetworkError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const apiError = error as Partial<ApiError>;
  return apiError.status === null || apiError.errorCode === 'NETWORK_ERROR';
}

function buildOfflineError(): ApiError {
  return {
    status: null,
    message: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra kết nối mạng.',
    errorCode: 'NETWORK_ERROR',
  };
}

async function fetchWithDedupAndCache<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
  options?: CatalogRequestOptions
): Promise<T> {
  const force = Boolean(options?.force);

  if (!force) {
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }

    if (Date.now() < offlineCooldownUntil) {
      throw buildOfflineError();
    }
  } else {
    offlineCooldownUntil = 0;
  }

  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fetcher()
    .then((data) => {
      offlineCooldownUntil = 0;
      responseCache.set(key, { expiresAt: Date.now() + ttlMs, data });
      return data;
    })
    .catch((error: unknown) => {
      if (isNetworkError(error)) {
        offlineCooldownUntil = Date.now() + OFFLINE_COOLDOWN_MS;
      }
      throw error;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
}

function buildProductListParams(query: ProductListQuery): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  if (query.page) params.page = query.page;
  if (query.pageSize) params.pageSize = query.pageSize;
  if (query.categoryId) params.categoryId = query.categoryId;
  if (query.minPrice) params.minPrice = query.minPrice;
  if (query.maxPrice) params.maxPrice = query.maxPrice;
  if (query.inStock !== undefined) params.inStock = query.inStock;
  return params;
}

function buildListingParams(query: ListingQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {};
  if (query.page) params.page = query.page;
  if (query.pageSize) params.pageSize = query.pageSize;
  if (query.productId) params.productId = query.productId;
  if (query.categoryId) params.categoryId = query.categoryId;
  if (query.search) params.search = query.search;
  if (query.minPrice) params.minPrice = query.minPrice;
  if (query.maxPrice) params.maxPrice = query.maxPrice;
  if (query.sort) params.sort = query.sort;
  return params;
}

export const catalogApi = {
  listCategories(options?: CatalogRequestOptions): Promise<PaginatedResponse<CategoryDto>> {
    return fetchWithDedupAndCache(
      'categories:pageSize=100',
      CATEGORIES_TTL_MS,
      () =>
        httpClient.get<PaginatedResponse<CategoryDto>>(API_PATHS.CATEGORIES.LIST, {
          params: { pageSize: 100 },
        }),
      options
    );
  },

  listProducts(
    query: ProductListQuery = {},
    options?: CatalogRequestOptions
  ): Promise<PaginatedResponse<ProductListItemDto>> {
    const params = buildProductListParams(query);
    const cacheKey = `products:${JSON.stringify(
      Object.entries(params).sort(([a], [b]) => a.localeCompare(b))
    )}`;

    return fetchWithDedupAndCache(
      cacheKey,
      PRODUCTS_TTL_MS,
      () =>
        httpClient.get<PaginatedResponse<ProductListItemDto>>(API_PATHS.PRODUCTS.LIST, {
          params,
        }),
      options
    );
  },

  getProduct(id: string, options?: CatalogRequestOptions): Promise<ProductDetailDto> {
    return fetchWithDedupAndCache(
      `product:${id}`,
      PRODUCTS_TTL_MS,
      () => httpClient.get<ProductDetailDto>(API_PATHS.PRODUCTS.DETAIL(id)),
      options
    );
  },

  listListings(
    query: ListingQuery = {},
    options?: CatalogRequestOptions
  ): Promise<PaginatedResponse<ListingItemDto>> {
    const params = buildListingParams(query);
    const cacheKey = `listings:${JSON.stringify(
      Object.entries(params).sort(([a], [b]) => a.localeCompare(b))
    )}`;

    return fetchWithDedupAndCache(
      cacheKey,
      PRODUCTS_TTL_MS,
      () =>
        httpClient.get<PaginatedResponse<ListingItemDto>>(API_PATHS.LISTINGS.LIST, {
          params,
        }),
      options
    );
  },

  getListing(id: string, options?: CatalogRequestOptions): Promise<ListingDetailDto> {
    return fetchWithDedupAndCache(
      `listing:${id}`,
      PRODUCTS_TTL_MS,
      () => httpClient.get<ListingDetailDto>(API_PATHS.LISTINGS.DETAIL(id)),
      options
    );
  },

  clearCache(): void {
    responseCache.clear();
    offlineCooldownUntil = 0;
  },
};
