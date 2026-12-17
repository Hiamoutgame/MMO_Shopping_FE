import type { Money } from './common';

export type CampaignStatus =
  'DRAFT' | 'UPCOMING' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ENDED' | 'CLOSED';

export type CampaignLifecycleAction = 'activate' | 'pause' | 'end' | 'close';

export type BuffType = 'VIEW' | 'LIKE' | 'FOLLOW' | 'COMMENT' | 'SHARE';

interface CampaignBase {
  id: string;
  productId: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  buffType: BuffType;
  platform: string | null;
  startTime: string;
  endTime: string;
  status: CampaignStatus;
}

export interface CampaignDto extends CampaignBase {
  inputType: 'QUANTITY' | 'COMMENTS';
  minQuantity: number;
  maxQuantity: number;
  productName: string | null;
  // VND cho 1.000 lượt, đã gồm hoa hồng.
  pricePerThousand: Money | null;
}

export interface AdminCampaignDto extends CampaignBase {
  maxQuantityPerOrder: number;
  externalServiceId: number | null;
  externalMinQuantity: number | null;
  pricePerThousand: Money | null;
}

export type ParticipantStatus =
  'PENDING' | 'CHECKING' | 'PROCESSING' | 'COMPLETED' | 'PARTIAL_SUCCESS' | 'FAILED' | 'CANCELLED';

export interface BuffRequestDto {
  id: string;
  campaignId: string;
  targetMasked: string;
  requestedQuantity: number;
  completedQuantity: number;
  failedQuantity: number;
  status: ParticipantStatus;
  unitPrice: Money;
  currency: string;
  joinedAt: string;
  cancelledAt: string | null;
}

export interface RequestStatusHistoryDto {
  from: ParticipantStatus;
  to: ParticipantStatus;
  at: string;
  // accountId của admin đã đổi.
  by: string;
  note?: string;
}

export interface AdminCampaignRequestDto extends BuffRequestDto {
  accountId: string;
  orderId: string | null;
  statusHistory: RequestStatusHistoryDto[];
  account: { id: string; email: string; name: string } | null;
}

export interface UpdateRequestStatusRequest {
  status: ParticipantStatus;
  note?: string;
  externalOrderId?: string;
  completedQuantity?: number;
  failedQuantity?: number;
}

export interface MyRequestDto extends BuffRequestDto {
  campaign: { id: string; name: string; slug: string } | null;
}

export type CreateBuffRequest = { targetAccount: string } & (
  { requestedQuantity: number } | { comments: string[] }
);

// Dịch vụ của nhà cung cấp mà BE đặt đơn được.
export interface ProviderServiceDto {
  serviceId: number;
  name: string;
  category: string;
  platform: string;
  type: 'Default' | 'Custom Comments';
  rate: string;
  min: number;
  max: number;
}

export interface CreateCampaignRequest {
  name: string;
  description?: string;
  buffType: BuffType;
  platform: string;
  externalServiceId: number;
  maxQuantityPerOrder: number;
}

export interface BuffPricingSettings {
  usdToVnd: number;
  commissionPercent: number;
}

export interface RepriceResult {
  settings: BuffPricingSettings;
  updated: number;
  unavailable: string[];
}

export type UpdateCampaignRequest = Partial<CreateCampaignRequest>;

// Account lấy từ phiên đăng nhập ở BE; không gửi accountId.
export interface CalculatePriceRequest {
  productId: string;
  quantity: number;
  couponCode?: string;
}

export interface PriceCalculationDto {
  basePrice: Money;
  finalPrice: Money;
  totalDiscount: Money;
  discountPercentage: string;
}
