import type { Money } from './common';

export type ProductUiStatus = 'online' | 'offline' | 'out_of_stock';

export type AccountAvailability = 'AVAILABLE' | 'RESERVED' | 'SOLD';

export interface ProductVariant {
  id: string;
  name: string;
  price: Money;
  availableQuantity: number;
}

export interface Product {
  id: string;
  name: string;
  slug?: string;
  description: string;
  price: Money;
  originalPrice?: Money;
  status: ProductUiStatus;
  availabilityStatus?: AccountAvailability;
  category: string;
  categoryId?: string;
  tags?: string[];
  maskedUsername?: string;
  verifiedBadge?: boolean;
  followerCount?: number;
  likeCount?: number;
  videoCount?: number;
  engagementRate?: number;
  metaTags?: string[];
  imageUrl?: string;
  imageUrls?: string[];
  isPopular?: boolean;
  groupId?: string;
  variantLabel?: string;
  totalAvailable?: number;
  variants?: ProductVariant[];
}

export type ProductCategory =
  | 'chatgpt'
  | 'canva'
  | 'gemini'
  | 'youtube'
  | 'capcut'
  | 'adobe'
  | 'gmail'
  | 'drive'
  | 'office'
  | 'vpn'
  | 'hma'
  | 'voucher'
  | 'vietmap'
  | 'turnitin'
  | 'netflix'
  | 'claude'
  | 'copilot'
  | 'other';
