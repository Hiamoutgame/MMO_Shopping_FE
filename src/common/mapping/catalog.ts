import type { AccountAvailability, Product, ProductUiStatus, ProductVariant } from '../models/product';
import type { ProductListItemDto, ProductVariantDto } from '../models/catalog';

export function mapProductStatus(dto: ProductListItemDto): ProductUiStatus {
  if (dto.availabilityStatus === 'RESERVED') return 'offline';
  if (dto.availabilityStatus === 'SOLD') return 'out_of_stock';
  return dto.totalAvailable > 0 ? 'online' : 'out_of_stock';
}

export function mapAvailabilityStatus(dto: ProductListItemDto): AccountAvailability {
  if (dto.availabilityStatus) return dto.availabilityStatus;
  return dto.totalAvailable > 0 ? 'AVAILABLE' : 'SOLD';
}

export function mapProductVariant(variant: ProductVariantDto): ProductVariant {
  return {
    id: variant.id,
    name: variant.name,
    price: variant.price,
    availableQuantity: variant.availableQuantity,
  };
}

function buildMaskedUsername(dto: ProductListItemDto): string | undefined {
  const explicit = dto.maskedUsername ?? dto.publicMetadata?.maskedUsername;
  if (explicit) return explicit.startsWith('@') ? explicit : `@${explicit}`;
  const slugPart = (dto.slug || '').replace(/^tiktok-/, '').replace(/[^a-z0-9]/gi, '').slice(0, 4);
  return slugPart ? `@${slugPart}***` : undefined;
}

export function mapProductDto(dto: ProductListItemDto): Product {
  const variants = (dto.variants ?? []).map(mapProductVariant);
  const meta = dto.publicMetadata;
  const followerCount = dto.followerCount ?? meta?.followerCount;
  const likeCount = dto.likeCount ?? meta?.likeCount ?? meta?.averageLikes;

  return {
    id: dto.id,
    name: dto.name,
    slug: dto.slug,
    description: dto.description ?? '',
    price: dto.minPrice ?? variants[0]?.price ?? '0',
    originalPrice: dto.minPrice ?? undefined,
    status: mapProductStatus(dto),
    availabilityStatus: mapAvailabilityStatus(dto),
    category: dto.categories[0]?.name ?? '',
    categoryId: dto.categories[0]?.id,
    tags: dto.tags ?? [],
    maskedUsername: buildMaskedUsername(dto),
    verifiedBadge: dto.verifiedBadge ?? meta?.verifiedBadge ?? false,
    followerCount,
    likeCount,
    videoCount: meta?.videoCount,
    engagementRate: meta?.engagementRate,
    imageUrl: dto.imageUrls?.[0],
    imageUrls: dto.imageUrls ?? [],
    totalAvailable: dto.totalAvailable,
    variants,
  };
}
