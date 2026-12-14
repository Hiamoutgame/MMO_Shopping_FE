import type { StatusTone } from '../../components/StatusBadge/StatusBadge';
import type { BuffType, ParticipantStatus } from '../models/chungSuc';
import { BUFF_REQUEST_STATUS_LABELS } from './labels';

export const REQUEST_STATUS_LABELS = BUFF_REQUEST_STATUS_LABELS;

export const BUFF_TYPE_LABELS: Record<BuffType, string> = {
  VIEW: 'Lượt xem',
  LIKE: 'Lượt thích',
  FOLLOW: 'Người theo dõi',
  COMMENT: 'Bình luận',
  SHARE: 'Lượt chia sẻ',
};

const PLATFORM_LABELS: Record<string, string> = {
  tiktok: 'TikTok',
  facebook: 'Facebook',
  instagram: 'Instagram',
  youtube: 'YouTube',
  twitter: 'Twitter',
};

export function platformLabel(platform: string | null): string {
  if (!platform) return 'Khác';
  return PLATFORM_LABELS[platform.toLowerCase()] ?? platform;
}

// Khớp ADMIN_STATUS_TRANSITIONS ở BE (request-status.enum.ts).
export const ADMIN_REQUEST_TRANSITIONS: Partial<Record<ParticipantStatus, ParticipantStatus[]>> = {
  PENDING: ['CHECKING', 'PROCESSING', 'FAILED', 'CANCELLED'],
  CHECKING: ['PROCESSING', 'FAILED', 'CANCELLED'],
  PROCESSING: ['COMPLETED', 'PARTIAL_SUCCESS', 'FAILED'],
};

export function requestStatusTone(status: ParticipantStatus): StatusTone {
  switch (status) {
    case 'COMPLETED':
      return 'green';
    case 'PARTIAL_SUCCESS':
    case 'CHECKING':
    case 'PROCESSING':
      return 'blue';
    case 'PENDING':
      return 'amber';
    case 'FAILED':
      return 'red';
    default:
      return 'gray';
  }
}
