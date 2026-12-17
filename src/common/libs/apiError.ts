import { toVietnameseError } from './errorMessages';

export function readApiError(reason: unknown, fallback = 'Yêu cầu thất bại. Vui lòng thử lại.'): string {
  return toVietnameseError(reason, fallback);
}
