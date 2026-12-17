const VIETNAMESE_DIACRITIC_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

const EXACT_ERROR_MESSAGES: Record<string, string> = {
  'Cart is empty.': 'Giỏ hàng đang trống.',
  'Cart not found.': 'Không tìm thấy giỏ hàng.',
  'Cart contains inactive product.': 'Giỏ hàng có sản phẩm đã ngừng bán.',
  'Inventory is not available.': 'Tài khoản này đã được bán hoặc không còn khả dụng.',
  'Product is not available.': 'Sản phẩm hiện không bán.',
  'Product variant is not available.': 'Phân loại này hiện không bán.',
  'Wallet balance is insufficient.': 'Số dư ví không đủ.',
  'Voucher not found.': 'Mã giảm giá không tồn tại.',
  'Voucher is not active now.': 'Mã giảm giá chưa bắt đầu hoặc đã hết hạn.',
  'Voucher is not available to customers.': 'Mã giảm giá không áp dụng cho tài khoản này.',
  'Voucher usage limit reached.': 'Mã giảm giá đã hết lượt sử dụng.',
  'Voucher account limit reached.': 'Bạn đã dùng hết lượt của mã giảm giá này.',
  'Order does not meet voucher minimum.': 'Đơn hàng chưa đạt giá trị tối thiểu của mã giảm giá.',
  'Percentage voucher cannot exceed 100.': 'Mức giảm không được vượt quá 100%.',
  'Voucher endsAt must be after startsAt.': 'Ngày kết thúc phải sau ngày bắt đầu.',
  'Order not found.': 'Không tìm thấy đơn hàng.',
  'Order not found': 'Không tìm thấy đơn hàng.',
  'Order is not refundable.': 'Đơn hàng này không thể hoàn tiền.',
  'Refund amount exceeds refundable balance.': 'Số tiền hoàn vượt quá số tiền còn có thể hoàn.',
  'Order item not found.': 'Không tìm thấy sản phẩm trong đơn.',
  'Order item not found': 'Không tìm thấy sản phẩm trong đơn.',
  'Warranty period has expired.': 'Đã hết hạn bảo hành.',
  'An active warranty claim already exists for this item.':
    'Tài khoản này đã có yêu cầu bảo hành đang xử lý.',
  'Warranty claim not found.': 'Không tìm thấy yêu cầu bảo hành.',
  'Replacement inventory item is not AVAILABLE.': 'Tài khoản thay thế không còn trong kho.',
  'Inventory item not found.': 'Không tìm thấy tài khoản trong kho.',
  'Ticket not found.': 'Không tìm thấy yêu cầu hỗ trợ.',
  'Ticket is closed.': 'Yêu cầu hỗ trợ đã đóng.',
  'Campaign is not active': 'Gói buff hiện không hoạt động.',
  'Campaign is not currently running': 'Gói buff chưa bắt đầu hoặc đã kết thúc.',
  'Campaign not found': 'Không tìm thấy gói buff.',
  'Start time must be before end time': 'Thời gian bắt đầu phải trước thời gian kết thúc.',
  'Access denied.': 'Bạn không có quyền truy cập.',
  'Access denied': 'Bạn không có quyền truy cập.',
  'Direct payment is currently disabled.': 'Thanh toán QR đang tạm ngừng.',
  'Missing or invalid token': 'Vui lòng đăng nhập để tiếp tục.',
  'Invalid or expired access token': 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'Duplicate entry. Record already exists.': 'Dữ liệu đã tồn tại.',
};

const PREFIX_ERROR_MESSAGES: Array<[string, string]> = [
  ['Quantity must be between', 'Số lượng nằm ngoài giới hạn của gói.'],
  ['Warranty claim is already finalized', 'Yêu cầu bảo hành đã kết thúc, không thể thay đổi.'],
  ['Cannot transition ticket', 'Không thể chuyển yêu cầu hỗ trợ sang trạng thái này.'],
  ['Invalid inventory transition', 'Không thể chuyển kho sang trạng thái này.'],
  ['Event in status', 'Giao dịch ngân hàng này không thể xử lý ở trạng thái hiện tại.'],
];

const ERROR_CODE_MESSAGES: Record<string, string> = {
  NETWORK_ERROR: 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng.',
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  EMAIL_ALREADY_EXISTS: 'Email đã được sử dụng.',
  INSUFFICIENT_BALANCE: 'Số dư ví không đủ.',
  INSUFFICIENT_FUNDS: 'Số dư ví không đủ.',
  EMPTY_CART: 'Giỏ hàng đang trống.',
  INVENTORY_NOT_AVAILABLE: 'Tài khoản này đã được bán hoặc không còn khả dụng.',
  PRODUCT_NOT_AVAILABLE: 'Sản phẩm hiện không bán.',
  VARIANT_NOT_AVAILABLE: 'Phân loại này hiện không bán.',
  UNSUPPORTED_FULFILLMENT: 'Sản phẩm này chưa hỗ trợ mua tự động.',
  WARRANTY_EXPIRED: 'Đã hết hạn bảo hành.',
  DIRECT_PAYMENT_DISABLED: 'Thanh toán QR đang tạm ngừng.',
  PAYMENT_PROVIDER_NOT_CONFIGURED: 'Cổng thanh toán chưa được cấu hình.',
  PAYMENT_PROVIDER_UNAVAILABLE: 'Cổng thanh toán đang gián đoạn. Vui lòng thử lại sau.',
  TOO_MANY_PENDING_DEPOSITS: 'Bạn có quá nhiều yêu cầu nạp đang chờ.',
  DEPOSIT_AMOUNT_OUT_OF_RANGE: 'Số tiền nạp nằm ngoài giới hạn cho phép.',
  IDEMPOTENCY_CONFLICT: 'Yêu cầu đã thay đổi. Vui lòng tải lại trang và thử lại.',
  IDEMPOTENCY_KEY_REQUIRED: 'Yêu cầu không hợp lệ. Vui lòng tải lại trang.',
  CAMPAIGN_PRICE_NOT_SET: 'Gói buff chưa được cấu hình giá.',
  INVITE_CODE_ALREADY_PENDING: 'Link này đang có một yêu cầu chưa hoàn tất.',
  REQUEST_NOT_CANCELLABLE: 'Chỉ hủy được yêu cầu đang chờ xử lý.',
  LAST_ACTIVE_ADMIN: 'Không thể khóa, xóa hoặc hạ quyền quản trị viên cuối cùng.',
  CATEGORY_IN_USE: 'Danh mục đang được sử dụng, không thể xóa.',
  MANUAL_REFUND_DETAILS_REQUIRED: 'Vui lòng nhập lý do và mã giao dịch ngân hàng.',
  INTERNAL_ERROR: 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
};

export function toVietnameseError(error: unknown, fallback: string): string {
  const errObj =
    error && typeof error === 'object' ? (error as { message?: unknown; errorCode?: unknown }) : null;
  const rawMessage = typeof errObj?.message === 'string' ? errObj.message.trim() : '';
  const errorCode = typeof errObj?.errorCode === 'string' ? errObj.errorCode.trim() : '';

  if (rawMessage) {
    if (VIETNAMESE_DIACRITIC_REGEX.test(rawMessage)) {
      return rawMessage;
    }
    if (Object.prototype.hasOwnProperty.call(EXACT_ERROR_MESSAGES, rawMessage)) {
      return EXACT_ERROR_MESSAGES[rawMessage];
    }
    for (const [prefix, translated] of PREFIX_ERROR_MESSAGES) {
      if (rawMessage.startsWith(prefix)) {
        return translated;
      }
    }
  }

  if (errorCode && Object.prototype.hasOwnProperty.call(ERROR_CODE_MESSAGES, errorCode)) {
    return ERROR_CODE_MESSAGES[errorCode];
  }

  return fallback;
}
