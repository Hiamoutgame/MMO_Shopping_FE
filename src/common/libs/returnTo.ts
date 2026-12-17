import { APP_CONSTANTS } from '../const/app';

export function loginPathFor(returnTo: string): string {
  return `${APP_CONSTANTS.ROUTES.LOGIN}?returnTo=${encodeURIComponent(returnTo)}`;
}

// Chỉ nhận đường dẫn nội bộ, để link đăng nhập không chuyển khách sang trang giả mạo.
export function safeReturnTo(value: string | null): string | null {
  if (!value?.startsWith('/')) return null;
  try {
    const target = new URL(value, window.location.origin);
    if (target.origin !== window.location.origin || target.pathname.startsWith('//')) return null;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return null;
  }
}
