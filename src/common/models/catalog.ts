import type { Money } from './common';

export type ProductStatus = 'ACTIVE' | 'INACTIVE' | 'DRAFT' | 'ARCHIVED';

export type CategoryStatus = 'ACTIVE' | 'INACTIVE';

export type ListingSort = 'newest' | 'price_asc' | 'price_desc';

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  status?: CategoryStatus;
  parentId?: string | null;
  description?: string | null;
}

export interface ProductPublicMetadataDto {
  followerCount?: number;
  followingCount?: number;
  videoCount?: number;
  likeCount?: number;
  averageLikes?: number;
  averageViews?: number;
  engagementRate?: number;
  niche?: string;
  verifiedBadge?: boolean;
  maskedUsername?: string;
  accountAge?: string;
  lastActiveDate?: string;
  region?: string;
  language?: string;
}

export interface ProductListItemDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrls: string[] | null;
  minPrice: Money | null;
  totalAvailable: number;
  warrantyDurationDays?: number | null;
  categories: CategoryDto[];
  tags?: string[];
  availabilityStatus?: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  maskedUsername?: string;
  verifiedBadge?: boolean;
  followerCount?: number;
  likeCount?: number;
  publicMetadata?: ProductPublicMetadataDto | null;
}

export interface ProductDetailDto {
  product: ProductListItemDto;
}

export interface ProductListQuery {
  page?: number;
  pageSize?: number;
  categoryId?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: boolean;
}

export interface ListingItemDto {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  price: Money;
  warrantyDurationDays: number | null;
  previewImages: string[];
  publicMetadata: ProductPublicMetadataDto;
  createdAt: string;
}

export interface ListingDetailItemDto extends ListingItemDto {
  productDescription: string | null;
  productImageUrls: string[];
}

export interface ListingDetailDto {
  listing: ListingDetailItemDto;
}

export interface ListingQuery {
  page?: number;
  pageSize?: number;
  productId?: string;
  categoryId?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: ListingSort;
}
