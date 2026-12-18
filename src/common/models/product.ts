import type { Money } from './common';

export type ProductUiStatus = 'online' | 'offline' | 'out_of_stock';

export type AccountAvailability = 'AVAILABLE' | 'RESERVED' | 'SOLD';

export interface Product {
  id: string;
  productId?: string;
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
  niche?: string;
  warrantyDurationDays?: number | null;
  metaTags?: string[];
  imageUrl?: string;
  imageUrls?: string[];
  isPopular?: boolean;
  groupId?: string;
  totalAvailable?: number;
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
