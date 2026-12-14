import type {
  AccountStatus,
  ActivityAction,
  CategoryStatus,
  DiscountType,
  FulfillmentType,
  IntegrationAuthType,
  InventoryStatus,
  OrderStatus,
  PaymentEventStatus,
  PaymentStatus,
  PaymentTransactionStatus,
  ProductStatus,
  SeasonStatus,
  TestCampaignStatus,
  TicketStatus,
  VariantStatus,
  WalletTransactionType,
} from '../models/admin';
import type { CampaignStatus, ParticipantStatus } from '../models/chungSuc';
import type { DepositStatus } from '../models/wallet';
import type { WarrantyClaimStatus } from '../models/warranty';

export function labelOf(
  map: Record<string, string>,
  value: string | null | undefined,
): string {
  if (value == null || value === '') return '—';
  return Object.prototype.hasOwnProperty.call(map, value) ? map[value] : 'Không xác định';
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Chờ thanh toán',
  PROCESSING: 'Đang xử lý',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
  PARTIALLY_REFUNDED: 'Hoàn tiền một phần',
  REFUNDED: 'Đã hoàn tiền',
};

export const ORDER_PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  FAILED: 'Thanh toán thất bại',
  REFUNDED: 'Đã hoàn tiền',
};

export const DEPOSIT_STATUS_LABELS: Record<DepositStatus | PaymentTransactionStatus, string> = {
  PENDING: 'Đang chờ',
  SUCCEEDED: 'Thành công',
  FAILED: 'Thất bại',
  CANCELLED: 'Đã hủy',
};

export const PAYMENT_TRANSACTION_TYPE_LABELS: Record<string, string> = {
  DEPOSIT: 'Nạp tiền',
  REFUND: 'Hoàn tiền',
};

export const PAYMENT_EVENT_STATUS_LABELS: Record<PaymentEventStatus, string> = {
  RECEIVED: 'Mới nhận',
  PROCESSED: 'Đã xử lý',
  IGNORED: 'Đã bỏ qua',
  NEEDS_REVIEW: 'Cần kiểm tra',
  RESOLVED: 'Đã giải quyết',
};

export const WALLET_TRANSACTION_TYPE_LABELS: Record<WalletTransactionType, string> = {
  CREDIT: 'Cộng tiền',
  DEBIT: 'Trừ tiền',
};

export const WALLET_TRANSACTION_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Đang chờ',
  COMPLETED: 'Hoàn tất',
  FAILED: 'Thất bại',
  REVERSED: 'Đã đảo giao dịch',
};

export const WALLET_PURPOSE_LABELS: Record<string, string> = {
  DEPOSIT: 'Nạp tiền',
  ORDER_PAYMENT: 'Thanh toán đơn hàng',
  ADMIN_ADJUSTMENT: 'Admin điều chỉnh số dư',
  ADMIN_SELF_CREDIT: 'Admin tự cộng ví',
  DEPOSIT_BONUS: 'Thưởng nạp tiền',
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: 'Hoạt động',
  INACTIVE: 'Ngừng hoạt động',
  SUSPENDED: 'Bị khóa',
};

export const ROLE_CODE_LABELS: Record<string, string> = {
  USER: 'Khách hàng',
  ADMIN: 'Quản trị viên',
};

export const CATALOG_ACTIVE_STATUS_LABELS: Record<CategoryStatus | VariantStatus, string> = {
  ACTIVE: 'Đang bán',
  INACTIVE: 'Ngừng bán',
};

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  DRAFT: 'Bản nháp',
  ACTIVE: 'Đang bán',
  INACTIVE: 'Ngừng bán',
  ARCHIVED: 'Đã lưu trữ',
};

export const FULFILLMENT_TYPE_LABELS: Record<FulfillmentType, string> = {
  AUTO: 'Tự động',
  MANUAL: 'Thủ công',
  EXTERNAL: 'Qua hệ thống ngoài',
};

export const INVENTORY_STATUS_LABELS: Record<InventoryStatus, string> = {
  AVAILABLE: 'Còn hàng',
  RESERVED: 'Đang giữ chỗ',
  SOLD: 'Đã bán',
  VOID: 'Đã hủy',
};

export const DISCOUNT_TYPE_LABELS: Record<DiscountType, string> = {
  PERCENTAGE: 'Giảm theo %',
  FIXED_AMOUNT: 'Giảm số tiền cố định',
};

export const SEASON_STATUS_LABELS: Record<SeasonStatus, string> = {
  DRAFT: 'Bản nháp',
  UPCOMING: 'Sắp diễn ra',
  ACTIVE: 'Đang diễn ra',
  PAUSED: 'Tạm dừng',
  ENDED: 'Đã kết thúc',
  ARCHIVED: 'Đã lưu trữ',
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  DRAFT: 'Bản nháp',
  UPCOMING: 'Sắp diễn ra',
  ACTIVE: 'Đang chạy',
  PAUSED: 'Tạm dừng',
  COMPLETED: 'Hoàn tất',
  ENDED: 'Đã kết thúc',
  CLOSED: 'Đã đóng',
};

export const BUFF_REQUEST_STATUS_LABELS: Record<ParticipantStatus, string> = {
  PENDING: 'Chờ xử lý',
  CHECKING: 'Đang kiểm tra',
  PROCESSING: 'Đang chạy',
  COMPLETED: 'Hoàn tất',
  PARTIAL_SUCCESS: 'Hoàn tất một phần',
  FAILED: 'Thất bại',
  CANCELLED: 'Đã hủy',
};

export const WARRANTY_STATUS_LABELS: Record<WarrantyClaimStatus, string> = {
  REQUESTED: 'Chờ xử lý',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  FULFILLED: 'Đã xử lý',
  CANCELLED: 'Đã hủy',
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Mới mở',
  PENDING_ADMIN: 'Chờ shop trả lời',
  PENDING_USER: 'Chờ khách trả lời',
  RESOLVED: 'Đã giải quyết',
  CLOSED: 'Đã đóng',
};

export const TICKET_SENDER_LABELS: Record<'USER' | 'ADMIN' | 'SYSTEM', string> = {
  USER: 'Khách hàng',
  ADMIN: 'Shop',
  SYSTEM: 'Hệ thống',
};

export const ACTIVITY_ACTION_LABELS: Record<ActivityAction, string> = {
  LOGIN_SUCCESS: 'Đăng nhập thành công',
  LOGIN_FAILED: 'Đăng nhập thất bại',
  LOGOUT: 'Đăng xuất',
  PURCHASE: 'Mua hàng',
  DEPOSIT: 'Nạp tiền',
  PASSWORD_CHANGED: 'Đổi mật khẩu',
  PROFILE_UPDATED: 'Cập nhật thông tin',
  IP_AUTO_BLOCKED: 'Tự động chặn IP',
  ACCOUNT_AUTO_LOCKED: 'Tự động khóa tài khoản',
};

export const INTEGRATION_AUTH_TYPE_LABELS: Record<IntegrationAuthType, string> = {
  NONE: 'Không xác thực',
  API_KEY: 'API key',
  BEARER_TOKEN: 'Bearer token',
  HMAC: 'Chữ ký HMAC',
};

export const TEST_CAMPAIGN_STATUS_LABELS: Record<TestCampaignStatus, string> = {
  TESTING: 'Đang thử',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
  CONTINUE: 'Tiếp tục thử',
  SCALE: 'Mở rộng',
};

export const CASHBACK_STATUS_LABELS: Record<string, string> = {
  pending: 'Chờ duyệt',
  processing: 'Đang xử lý',
  approved: 'Đã duyệt',
  completed: 'Hoàn tất',
  success: 'Thành công',
  paid: 'Đã thanh toán',
  rejected: 'Từ chối',
  failed: 'Thất bại',
  recalled: 'Thu hồi',
};

export function cashbackStatusLabel(status: string | null | undefined): string {
  return labelOf(CASHBACK_STATUS_LABELS, status ? status.toLowerCase() : status);
}
