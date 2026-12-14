import { httpClient } from './httpClient';
import { API_PATHS } from '../const/apiPath';
import type { ProductListItemDto } from '../models/catalog';
import type { PaginatedResponse } from '../models/common';

export interface FavoriteItemDto {
  id?: string;
  productId: string;
  createdAt?: string;
  product?: ProductListItemDto | null;
}

export interface FavoritesQuery {
  page?: number;
  pageSize?: number;
}

export const favoriteApi = {
  list(query: FavoritesQuery = {}): Promise<PaginatedResponse<FavoriteItemDto>> {
    const params: Record<string, number> = {};
    if (query.page !== undefined) params.page = query.page;
    if (query.pageSize !== undefined) params.pageSize = query.pageSize;
    return httpClient.get<PaginatedResponse<FavoriteItemDto>>(API_PATHS.FAVORITES.LIST, { params });
  },

  add(productId: string): Promise<unknown> {
    return httpClient.post<unknown>(API_PATHS.FAVORITES.ITEM(productId));
  },

  remove(productId: string): Promise<unknown> {
    return httpClient.delete<unknown>(API_PATHS.FAVORITES.ITEM(productId));
  },
};
