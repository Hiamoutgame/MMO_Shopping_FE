import type { AccountAvailability, Product, ProductUiStatus } from '../models/product';
import type {
  ListingDetailItemDto,
  ListingItemDto,
  ProductListItemDto,
} from '../models/catalog';

export function mapProductStatus(dto: ProductListItemDto): ProductUiStatus {
  if (dto.availabilityStatus === 'RESERVED') return 'offline';
  if (dto.availabilityStatus === 'SOLD') return 'out_of_stock';
  return dto.totalAvailable > 0 ? 'online' : 'out_of_stock';
}

export function mapAvailabilityStatus(dto: ProductListItemDto): AccountAvailability {
  if (dto.availabilityStatus) return dto.availabilityStatus;
  return dto.totalAvailable > 0 ? 'AVAILABLE' : 'SOLD';
}

function buildMaskedUsernameFromSlug(slug: string, explicit?: string): string | undefined {
  if (explicit) return explicit.startsWith('@') ? explicit : `@${explicit}`;
  const slugPart = (slug || '').replace(/^tiktok-/, '').replace(/[^a-z0-9]/gi, '').slice(0, 4);
  return slugPart ? `@${slugPart}***` : undefined;
}

export function mapProductDto(dto: ProductListItemDto): Product {
  const meta = dto.publicMetadata;
  const followerCount = dto.followerCount ?? meta?.followerCount;
  const likeCount = dto.likeCount ?? meta?.likeCount ?? meta?.averageLikes;

  return {
    id: dto.id,
    productId: dto.id,
    name: dto.name,
    slug: dto.slug,
    description: dto.description ?? '',
    price: dto.minPrice ?? '0',
    originalPrice: dto.minPrice ?? undefined,
    status: mapProductStatus(dto),
    availabilityStatus: mapAvailabilityStatus(dto),
    category: dto.categories[0]?.name ?? '',
    categoryId: dto.categories[0]?.id,
    tags: dto.tags ?? [],
    maskedUsername: buildMaskedUsernameFromSlug(dto.slug, dto.maskedUsername ?? meta?.maskedUsername),
    verifiedBadge: dto.verifiedBadge ?? meta?.verifiedBadge ?? false,
    followerCount,
    likeCount,
    videoCount: meta?.videoCount,
    engagementRate: meta?.engagementRate,
    niche: meta?.niche,
    warrantyDurationDays: dto.warrantyDurationDays ?? null,
    imageUrl: dto.imageUrls?.[0],
    imageUrls: dto.imageUrls ?? [],
    totalAvailable: dto.totalAvailable,
  };
}

export function mapListingDto(dto: ListingItemDto | ListingDetailItemDto): Product {
  const meta = dto.publicMetadata ?? {};
  const detailDto = dto as Partial<ListingDetailItemDto>;
  const previewImages = Array.isArray(dto.previewImages) ? dto.previewImages : [];
  const productImageUrls = Array.isArray(detailDto.productImageUrls) ? detailDto.productImageUrls : [];
  const mergedImages = previewImages.length > 0 ? previewImages : productImageUrls;

  const tags: string[] = [];
  if (meta.niche) tags.push(meta.niche);
  if (meta.videoCount !== undefined) tags.push(`${meta.videoCount} video`);
  if (dto.warrantyDurationDays && dto.warrantyDurationDays > 0) {
    tags.push(`BH ${dto.warrantyDurationDays} ngày`);
  }

  return {
    id: dto.id,
    productId: dto.productId,
    name: dto.productName,
    slug: dto.productSlug,
    description: detailDto.productDescription ?? '',
    price: dto.price,
    originalPrice: dto.price,
    status: 'online',
    availabilityStatus: 'AVAILABLE',
    category: meta.niche || 'TikTok',
    tags,
    maskedUsername: buildMaskedUsernameFromSlug(dto.productSlug, meta.maskedUsername),
    verifiedBadge: Boolean(meta.verifiedBadge),
    followerCount: meta.followerCount,
    likeCount: meta.likeCount ?? meta.averageLikes,
    videoCount: meta.videoCount,
    engagementRate: meta.engagementRate,
    niche: meta.niche,
    warrantyDurationDays: dto.warrantyDurationDays ?? null,
    imageUrl: mergedImages[0],
    imageUrls: mergedImages,
    totalAvailable: 1,
  };
}
