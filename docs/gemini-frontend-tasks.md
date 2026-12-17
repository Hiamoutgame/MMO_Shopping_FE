# Giao việc frontend MMO Shopping cho Gemini

Ngày: 14/12/2026. Dự án: `MMO_Shopping_FE` (React 19, TypeScript, Vite, Tailwind). Mọi đường dẫn file tính từ thư mục này.

## 0. Lệnh giao cho Gemini

Dán nguyên đoạn này khi bắt đầu:

```text
Bạn là lập trình viên frontend của dự án MMO_Shopping_FE.
Đọc docs/gemini-frontend-tasks.md, docs/rules/design.md, docs/rules/reuse.md và docs/rules/structure.md trước khi sửa code.
Làm lần lượt từ T1 đến T9. Làm xong mỗi việc thì chạy npm run build và npm run lint, sửa hết lỗi,
báo lại file đã sửa và kết quả, rồi dừng chờ tôi duyệt mới làm việc tiếp theo.
Nếu API thật khác tài liệu, dừng lại và báo tôi. Không tự tạo dữ liệu giả để thay thế.
```

## 1. Quy tắc bắt buộc

1. Chỉ sửa trong `MMO_Shopping_FE`. Không sửa backend.
2. Dự án đang có nhiều file chưa commit. **Không** chạy `git reset`, `git checkout -- .`, `git restore`, `git stash`, `git clean`. Không tự commit hoặc push.
3. Mọi chữ người dùng nhìn thấy phải là tiếng Việt có dấu.
4. Giữ nguyên tiếng Anh cho giá trị gửi lên API: `status`, `type`, `purpose`, tên trường, đường dẫn. Chỉ đổi phần hiển thị (`label`), không đổi `value`.
5. Không tạo đơn, tài khoản, số tài khoản ngân hàng hay thông báo thành công giả khi API lỗi.
6. Gọi API qua `src/common/apis/httpClient.ts`; đường dẫn khai báo ở `src/common/const/apiPath.ts`. `httpClient` đã trả sẵn phần `data`.
7. Backend từ chối trường thừa trong body và query (`400`). Chỉ gửi đúng trường ghi trong tài liệu.
8. Tiền là chuỗi, ví dụ `"50000.0000"`. Hiển thị bằng `formatCurrency`, không tự tính lại tổng tiền của đơn.
9. Dùng lại component có sẵn: `Button`, `Input`, `StatusBadge`, `EmptyState`, `Pagination`, `ConfirmDialog`, `AdminForm`, `AdminModal`, `AdminState`.
10. Trang gọi API phải có: đang tải, trống, lỗi, nút thử lại, khóa nút khi đang gửi.
11. Không cài thêm thư viện.

### Từ được giữ nguyên

`MMO Shopping`, `TikTok`, `Facebook`, `Instagram`, `YouTube`, `Zalo`, `Telegram`, `Email`, `QR`, `2FA`, `OTP`, `VND`, `SKU`, `API`, `JSON`, `IP`, `ID`, `URL`, `Admin`, `Voucher`, `Buff`.

> **Lưu ý 15/12/2026 (`BIZ-UI-05`):** Từ `SePay` **KHÔNG** được hiển thị trên bất kỳ trang giao diện nào phía khách hàng (non-admin); chỉ giữ trong khu vực `/admin/*` và mã enum/API nội bộ.

## 2. Danh sách việc

| Mã | Việc | Chờ backend? |
|---|---|---|
| T1 | Bảng dịch trạng thái dùng chung, sửa trạng thái buff sai | Không |
| T2 | Dịch thông báo lỗi | Không |
| T3 | Việt hóa trang khách | Không |
| T4 | Việt hóa trang admin | Không |
| T5 | Thay QR giả bằng QR thật | Không |
| T6 | Ticket cho khách, thay form Liên hệ giả | Không |
| T7 | Yêu thích, trang tài khoản, đăng xuất mọi thiết bị | Không |
| T8 | Làm lại form nhập kho và form sản phẩm | Không |
| T9 | Xóa code cũ không dùng | Không |

---

## T1. Bảng dịch trạng thái dùng chung

**Vấn đề:** `labelFromStatus` trong `src/common/libs/adminStatus.ts` chỉ đổi `PARTIALLY_REFUNDED` thành `partially refunded`, không dịch.

**Làm:**
1. Tạo `src/common/libs/labels.ts`, chứa các bảng dưới đây.
2. Mỗi nghiệp vụ dùng bảng riêng, vì cùng `PENDING` nhưng nghĩa khác nhau.
3. Viết hàm `labelOf(map, value)`: có trong bảng thì trả tiếng Việt, rỗng thì trả `—`, không có thì trả `Không xác định`.
4. Thay mọi chỗ dùng `labelFromStatus`, rồi xóa hàm này.
5. Chuyển các bảng `STATUS_LABELS` đang nằm rải rác trong page về file chung.
6. Ô chọn (`select`) cũng phải hiện tiếng Việt: `{ label: labelOf(ORDER_STATUS_LABELS, s), value: s }`. Bỏ phần mã trong ngoặc như `Mới mở (OPEN)`.

### Bảng dịch

| Nghiệp vụ | Giá trị → Tiếng Việt |
|---|---|
| Đơn hàng | `PENDING` Chờ thanh toán · `PROCESSING` Đang xử lý · `COMPLETED` Hoàn tất · `CANCELLED` Đã hủy · `PARTIALLY_REFUNDED` Hoàn tiền một phần · `REFUNDED` Đã hoàn tiền |
| Thanh toán đơn | `PENDING` Chưa thanh toán · `PAID` Đã thanh toán · `FAILED` Thanh toán thất bại · `REFUNDED` Đã hoàn tiền |
| Giao dịch nạp | `PENDING` Đang chờ · `SUCCEEDED` Thành công · `FAILED` Thất bại · `CANCELLED` Đã hủy |
| Loại giao dịch | `DEPOSIT` Nạp tiền · `REFUND` Hoàn tiền |
| Giao dịch ngân hàng | `RECEIVED` Mới nhận · `PROCESSED` Đã xử lý · `IGNORED` Đã bỏ qua · `NEEDS_REVIEW` Cần kiểm tra · `RESOLVED` Đã giải quyết |
| Biến động ví | `CREDIT` Cộng tiền · `DEBIT` Trừ tiền |
| Trạng thái biến động ví | `PENDING` Đang chờ · `COMPLETED` Hoàn tất · `FAILED` Thất bại · `REVERSED` Đã đảo giao dịch |
| Mục đích biến động ví | `DEPOSIT` Nạp tiền · `ORDER_PAYMENT` Thanh toán đơn hàng · `ADMIN_ADJUSTMENT` Admin điều chỉnh số dư · `ADMIN_SELF_CREDIT` Admin tự cộng ví · `DEPOSIT_BONUS` Thưởng nạp tiền |
| Tài khoản | `ACTIVE` Hoạt động · `INACTIVE` Ngừng hoạt động · `SUSPENDED` Bị khóa |
| Vai trò | `USER` Khách hàng · `ADMIN` Quản trị viên |
| Danh mục, phân loại | `ACTIVE` Đang bán · `INACTIVE` Ngừng bán |
| Sản phẩm | `DRAFT` Bản nháp · `ACTIVE` Đang bán · `INACTIVE` Ngừng bán · `ARCHIVED` Đã lưu trữ |
| Cách giao hàng | `AUTO` Tự động · `MANUAL` Thủ công · `EXTERNAL` Qua hệ thống ngoài |
| Kho | `AVAILABLE` Còn hàng · `RESERVED` Đang giữ chỗ · `SOLD` Đã bán · `VOID` Đã hủy |
| Loại giảm giá | `PERCENTAGE` Giảm theo % · `FIXED_AMOUNT` Giảm số tiền cố định |
| ~~Mùa / sự kiện~~ | *(Retired 15/12/2026 — gỡ bỏ)* |
| Chiến dịch buff | `DRAFT` Bản nháp · `UPCOMING` Sắp diễn ra · `ACTIVE` Đang chạy · `PAUSED` Tạm dừng · `COMPLETED` Hoàn tất · `ENDED` Đã kết thúc · `CLOSED` Đã đóng |
| Yêu cầu buff | `PENDING` Chờ xử lý · `CHECKING` Đang kiểm tra · `PROCESSING` Đang chạy · `COMPLETED` Hoàn tất · `PARTIAL_SUCCESS` Hoàn tất một phần · `FAILED` Thất bại · `CANCELLED` Đã hủy |
| Bảo hành | `REQUESTED` Chờ xử lý · `APPROVED` Đã duyệt · `REJECTED` Từ chối · `FULFILLED` Đã xử lý · `CANCELLED` Đã hủy |
| Ticket | `OPEN` Mới mở · `PENDING_ADMIN` Chờ shop trả lời · `PENDING_USER` Chờ khách trả lời · `RESOLVED` Đã giải quyết · `CLOSED` Đã đóng |
| Người gửi ticket | `USER` Khách hàng · `ADMIN` Shop · `SYSTEM` Hệ thống |
| Nhật ký hoạt động | `LOGIN_SUCCESS` Đăng nhập thành công · `LOGIN_FAILED` Đăng nhập thất bại · `LOGOUT` Đăng xuất · `PURCHASE` Mua hàng · `DEPOSIT` Nạp tiền · `PASSWORD_CHANGED` Đổi mật khẩu · `PROFILE_UPDATED` Cập nhật thông tin · `IP_AUTO_BLOCKED` Tự động chặn IP · `ACCOUNT_AUTO_LOCKED` Tự động khóa tài khoản |
| Xác thực tool | `NONE` Không xác thực · `API_KEY` API key · `BEARER_TOKEN` Bearer token · `HMAC` Chữ ký HMAC |
| ~~Bán thử~~ | *(Retired 15/12/2026 — gỡ bỏ)* |
| Hoàn phí (chữ thường) | `pending` Chờ duyệt · `processing` Đang xử lý · `approved` Đã duyệt · `completed` Hoàn tất · `success` Thành công · `paid` Đã thanh toán · `rejected` Từ chối · `failed` Thất bại · `recalled` Thu hồi |

Trạng thái hoàn phí do dịch vụ ngoài trả về: đổi sang chữ thường trước khi tra bảng.

### Sửa lỗi trạng thái buff

Backend trả `COMPLETED` khi buff xong, frontend lại khai báo `SUCCESS`, nên yêu cầu đã xong bị trống nhãn.

- `src/common/models/chungSuc.ts`: trong `ParticipantStatus`, đổi `'SUCCESS'` thành `'COMPLETED'`.
- `src/common/libs/chungSucRequest.ts`: đổi ở nhãn, màu và `ADMIN_REQUEST_TRANSITIONS`.
- **Không** đổi `TestCampaignStatus`; trạng thái bán thử vẫn dùng `SUCCESS`.

**Xong khi:** không còn `labelFromStatus`, mọi badge và ô chọn trạng thái hiện tiếng Việt, request gửi lên vẫn dùng giá trị tiếng Anh.

---

## T2. Dịch thông báo lỗi

**Vấn đề:** `readApiError` và `getAdminErrorMessage` hiện thẳng `message` từ backend, nhiều câu là tiếng Anh. Một số trang còn đọc `error.message` trực tiếp.

**Làm:** tạo `src/common/libs/errorMessages.ts` với một hàm `toVietnameseError(error, fallback)`. Cho cả `readApiError` và `getAdminErrorMessage` gọi hàm này.

**Thứ tự xử lý:**
1. `message` có dấu tiếng Việt: giữ nguyên.
2. `message` khớp bảng câu tiếng Anh: dùng bản dịch.
3. `errorCode` có trong bảng mã riêng: dùng bản dịch.
4. Còn lại: dùng `fallback` của trang. Không hiện câu tiếng Anh gốc.

Xét câu trước, mã sau, vì nhiều lỗi khác nhau dùng chung mã `BAD_REQUEST`, `CONFLICT`, `NOT_FOUND`.

### Bảng câu tiếng Anh

| `message` | Tiếng Việt |
|---|---|
| `Cart is empty.` | Giỏ hàng đang trống. |
| `Cart not found.` | Không tìm thấy giỏ hàng. |
| `Cart contains inactive product.` | Giỏ hàng có sản phẩm đã ngừng bán. |
| `Inventory is not available.` | Sản phẩm đã hết hàng. |
| `Product is not available.` | Sản phẩm hiện không bán. |
| `Product variant is not available.` | Phân loại này hiện không bán. |
| `Wallet balance is insufficient.` | Số dư ví không đủ. |
| `Voucher not found.` | Mã giảm giá không tồn tại. |
| `Voucher is not active now.` | Mã giảm giá chưa bắt đầu hoặc đã hết hạn. |
| `Voucher is not available to customers.` | Mã giảm giá không áp dụng cho tài khoản này. |
| `Voucher usage limit reached.` | Mã giảm giá đã hết lượt sử dụng. |
| `Voucher account limit reached.` | Bạn đã dùng hết lượt của mã giảm giá này. |
| `Order does not meet voucher minimum.` | Đơn hàng chưa đạt giá trị tối thiểu của mã giảm giá. |
| `Percentage voucher cannot exceed 100.` | Mức giảm không được vượt quá 100%. |
| `Voucher endsAt must be after startsAt.` | Ngày kết thúc phải sau ngày bắt đầu. |
| `Order not found.` / `Order not found` | Không tìm thấy đơn hàng. |
| `Order is not refundable.` | Đơn hàng này không thể hoàn tiền. |
| `Refund amount exceeds refundable balance.` | Số tiền hoàn vượt quá số tiền còn có thể hoàn. |
| `Order item not found.` / `Order item not found` | Không tìm thấy sản phẩm trong đơn. |
| `Warranty period has expired.` | Đã hết hạn bảo hành. |
| `An active warranty claim already exists for this item.` | Tài khoản này đã có yêu cầu bảo hành đang xử lý. |
| `Warranty claim not found.` | Không tìm thấy yêu cầu bảo hành. |
| `Replacement inventory item is not AVAILABLE.` | Tài khoản thay thế không còn trong kho. |
| `Inventory item not found.` | Không tìm thấy tài khoản trong kho. |
| `Ticket not found.` | Không tìm thấy yêu cầu hỗ trợ. |
| `Ticket is closed.` | Yêu cầu hỗ trợ đã đóng. |
| `Campaign is not active` | Gói buff hiện không hoạt động. |
| `Campaign is not currently running` | Gói buff chưa bắt đầu hoặc đã kết thúc. |
| `Campaign not found` | Không tìm thấy gói buff. |
| `Start time must be before end time` | Thời gian bắt đầu phải trước thời gian kết thúc. |
| `Access denied.` / `Access denied` | Bạn không có quyền truy cập. |
| `Direct payment is currently disabled.` | Thanh toán QR đang tạm ngừng. |
| `Missing or invalid token` | Vui lòng đăng nhập để tiếp tục. |
| `Invalid or expired access token` | Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại. |
| `Duplicate entry. Record already exists.` | Dữ liệu đã tồn tại. |

Các câu có phần thay đổi, kiểm tra bằng phần đầu câu:

| Bắt đầu bằng | Tiếng Việt |
|---|---|
| `Quantity must be between` | Số lượng nằm ngoài giới hạn của gói. |
| `Warranty claim is already finalized` | Yêu cầu bảo hành đã kết thúc, không thể thay đổi. |
| `Cannot transition ticket` | Không thể chuyển yêu cầu hỗ trợ sang trạng thái này. |
| `Invalid inventory transition` | Không thể chuyển kho sang trạng thái này. |
| `Event in status` | Giao dịch ngân hàng này không thể xử lý ở trạng thái hiện tại. |

### Bảng mã lỗi riêng

| `errorCode` | Tiếng Việt |
|---|---|
| `NETWORK_ERROR` | Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng. |
| `UNAUTHORIZED` | Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại. |
| `FORBIDDEN` | Bạn không có quyền thực hiện thao tác này. |
| `INVALID_CREDENTIALS` | Email hoặc mật khẩu không đúng. |
| `EMAIL_ALREADY_EXISTS` | Email đã được sử dụng. |
| `INSUFFICIENT_BALANCE`, `INSUFFICIENT_FUNDS` | Số dư ví không đủ. |
| `EMPTY_CART` | Giỏ hàng đang trống. |
| `INVENTORY_NOT_AVAILABLE` | Sản phẩm đã hết hàng. |
| `PRODUCT_NOT_AVAILABLE` | Sản phẩm hiện không bán. |
| `VARIANT_NOT_AVAILABLE` | Phân loại này hiện không bán. |
| `UNSUPPORTED_FULFILLMENT` | Sản phẩm này chưa hỗ trợ mua tự động. |
| `WARRANTY_EXPIRED` | Đã hết hạn bảo hành. |
| `DIRECT_PAYMENT_DISABLED` | Thanh toán QR đang tạm ngừng. |
| `PAYMENT_PROVIDER_NOT_CONFIGURED` | Cổng thanh toán chưa được cấu hình. |
| `PAYMENT_PROVIDER_UNAVAILABLE` | Cổng thanh toán đang gián đoạn. Vui lòng thử lại sau. |
| `TOO_MANY_PENDING_DEPOSITS` | Bạn có quá nhiều yêu cầu nạp đang chờ. |
| `DEPOSIT_AMOUNT_OUT_OF_RANGE` | Số tiền nạp nằm ngoài giới hạn cho phép. |
| `IDEMPOTENCY_CONFLICT` | Yêu cầu đã thay đổi. Vui lòng tải lại trang và thử lại. |
| `IDEMPOTENCY_KEY_REQUIRED` | Yêu cầu không hợp lệ. Vui lòng tải lại trang. |
| `CAMPAIGN_PRICE_NOT_SET` | Gói buff chưa được cấu hình giá. |
| `INVITE_CODE_ALREADY_PENDING` | Link này đang có một yêu cầu chưa hoàn tất. |
| `REQUEST_NOT_CANCELLABLE` | Chỉ hủy được yêu cầu đang chờ xử lý. |
| `LAST_ACTIVE_ADMIN` | Không thể khóa, xóa hoặc hạ quyền quản trị viên cuối cùng. |
| `CATEGORY_IN_USE` | Danh mục đang được sử dụng, không thể xóa. |
| `MANUAL_REFUND_DETAILS_REQUIRED` | Vui lòng nhập lý do và mã giao dịch ngân hàng. |
| `INTERNAL_ERROR` | Hệ thống đang gặp sự cố. Vui lòng thử lại sau. |

**Sửa các trang đang đọc `message` trực tiếp:**
- `LoginPage`, `RegisterPage`, `OrderQrPaymentPage`, `ProductDetailPage`, `ProductsPage`
- `wallet/WalletPage`, `chung-suc/ChungSucCampaignsPage`
- Các trang trong `pages/cashback/`

Ở `ProductsPage` và `ProductDetailPage`, kiểm tra `err instanceof Error` luôn sai vì `httpClient` ném object thường. Dùng `readApiError` thay thế.

Lỗi kiểm tra form bằng Zod (`issue.message`) đã là tiếng Việt, giữ nguyên.

**Xong khi:** nhập voucher sai, đăng nhập sai và ngắt mạng đều hiện tiếng Việt.

---

## T3. Việt hóa trang khách

| File | Cần sửa |
|---|---|
| `components/OrderAccountCard/OrderAccountCard.tsx` | `User` → `Tài khoản`; `Copy` → `Sao chép` |
| `pages/wallet/WalletPage.tsx` | `entry.description \|\| entry.purpose`: khi không có mô tả thì hiện nhãn mục đích ở T1 |
| `pages/cashback/CashbackOrdersPage.tsx` | `order.status` ở danh sách và chi tiết |
| `pages/cashback/CashbackWithdrawalsPage.tsx` | `item.status` ở lịch sử rút tiền |
| `pages/cashback/CashbackWalletPage.tsx` | `log.type`: ưu tiên `log.description`; loại chưa biết thì hiện `Cộng tiền` hoặc `Trừ tiền` theo `log.isCredit` |
| `pages/HomePage.tsx` | `Like, Follow, View theo link` → `Tăng lượt thích, theo dõi, xem theo link` |
| `common/libs/adminForm.ts` | `phai la JSON object` → `phải là JSON object` |

Dịch cả chữ trong `aria-label`, `title`, `alt` và `placeholder`.

---

## T4. Việt hóa trang admin

Làm theo thứ tự: `AdminLayout` → `AdminCatalogPage` → `AdminFinancePage` → `AdminAccountsPage` → `AdminInventoryPage` → `AdminIntegrationsPage` → `AdminDashboardPage` → `AdminActivityLogsPage` → `AdminAuditLogsPage` → `AdminVouchersPage` → `AdminOrdersPage` → `AdminChungSucPage` → các page admin còn lại, gồm cả panel và modal.

### Menu

| Hiện tại | Đổi thành |
|---|---|
| Dashboard | Tổng quan |
| Catalog | Sản phẩm |
| Voucher | Mã giảm giá |
| Ticket hỗ trợ | Yêu cầu hỗ trợ |
| Chung sức | Buff tương tác |
| Kết nối tool | Kết nối công cụ |
| Nhật ký HĐ | Nhật ký hoạt động |
| Audit logs | Nhật ký quản trị |

### Từ dùng chung

| Tiếng Anh | Tiếng Việt | Tiếng Anh | Tiếng Việt |
|---|---|---|---|
| Create | Tạo mới | Status | Trạng thái |
| Edit | Sửa | Actions | Thao tác |
| Delete | Xóa | Created | Ngày tạo |
| Save / Saving... | Lưu / Đang lưu... | Updated | Cập nhật lúc |
| Cancel | Hủy | Name | Tên |
| Apply | Áp dụng | Display name | Tên hiển thị |
| Search | Tìm kiếm | Phone | Số điện thoại |
| Loading... | Đang tải... | Role | Vai trò |
| All statuses | Tất cả trạng thái | Last login | Đăng nhập gần nhất |
| All roles | Tất cả vai trò | Account | Tài khoản |
| All categories | Tất cả danh mục | Amount | Số tiền |
| From / To | Từ ngày / Đến ngày | Balance before / after | Số dư trước / sau |
| Type | Loại | Purpose | Mục đích |
| Value | Giá trị | Reference | Mã tham chiếu |
| Description | Mô tả | Wallet | Ví |
| Price | Giá | Currency | Tiền tệ |
| Category | Danh mục | Parent | Danh mục cha |
| Primary category | Danh mục chính | Variants | Phân loại |
| Slug | Đường dẫn (slug) | Fulfillment | Cách giao hàng |
| Image URLs, one per line | Link ảnh, mỗi dòng một link | Warranty days | Số ngày bảo hành |
| Inventory | Kho hàng | Reserved until | Giữ chỗ đến |
| Order item | Sản phẩm trong đơn | Sold at | Ngày bán |
| Followers | Số người theo dõi | Videos | Số video |
| Niche | Chủ đề kênh | Metadata | Dữ liệu bổ sung |
| Code | Mã | Discount type / value | Loại / Mức giảm |
| Minimum order | Đơn tối thiểu | Maximum discount | Giảm tối đa |
| Usage limit | Tổng lượt sử dụng | Per account limit | Lượt mỗi tài khoản |
| Starts at / Ends at | Bắt đầu / Kết thúc | Window | Thời gian áp dụng |
| Used | Đã dùng | Actor | Người thực hiện |
| Action | Hành động | Entity | Đối tượng |
| Net revenue | Doanh thu ròng | Open orders | Đơn đang xử lý |
| Summary report | Báo cáo tổng hợp | Current inventory | Tồn kho hiện tại |
| Authenticated | Đã đăng nhập | Anonymous | Chưa đăng nhập |
| Timezone | Múi giờ | Total | Tổng |

**Mẫu câu:**

| Tiếng Anh | Tiếng Việt |
|---|---|
| `Cannot load X.` | `Không thể tải X.` |
| `Cannot save X.` | `Không thể lưu X.` |
| `Cannot delete X.` | `Không thể xóa X.` |
| `No X` | `Chưa có X` |
| `Create X` / `Edit X` | `Tạo X` / `Sửa X` |

**Nhật ký quản trị:** `action` có nhiều mã như `ORDER_REFUND`, `VOUCHER_UPDATE`. Dịch các mã thường gặp; mã chưa có trong bảng thì giữ nguyên mã để admin tra cứu. Đây là ngoại lệ duy nhất của quy tắc "không hiện mã".

**Kiểm tra:** chạy lệnh dưới đây. Kết quả phải trống.

```powershell
Select-String -Path src\pages\admin\*.tsx,src\layouts\*.tsx -Pattern "Cannot (load|save|delete|resolve|sync|run)|All (statuses|roles|categories)|Saving\.\.\.|Loading\.\.\.|'(Save|Delete|Cancel|Edit|Updated|Created)'|title=`"No |^\s+(Cancel|Edit|Delete|Apply|Create .*)$"
```

Lệnh này không bắt được mọi trường hợp, nên vẫn phải mở từng trang để nhìn.

---

## T5. Thay QR giả bằng QR thật

**Vấn đề nghiêm trọng:** `src/common/apis/qrCheckoutApi.ts` gọi API không tồn tại, rồi tự tạo đơn giả với số tài khoản ngân hàng demo. Khách có thể chuyển nhầm tiền.

### Phải xóa

- `isFallbackEligible`, `buildDemoQrImageUrl`, các hàm đọc/ghi đơn cục bộ, `getLocalOrder`, `listLocalOrders`, `setLocalPaymentStatus`.
- `CHECKOUT.QR` và `ORDERS.PAYMENT` trong `apiPath.ts`.
- Đoạn gộp đơn cục bộ trong `OrdersPage.tsx` và `WarrantyCreatePage.tsx`.
- Khi mở ứng dụng, xóa hai khóa cũ trong localStorage: `mmo_local_qr_sessions_v1`, `mmo_local_qr_orders_v1`.

### API tạo đơn QR

`POST /checkout/direct`, header `Idempotency-Key`, cần đăng nhập.

```ts
interface DirectCheckoutRequest {
  email: string; // email của user đang đăng nhập
  paymentMethod: 'SEPAY_DIRECT';
  voucherCode?: string;
}

interface DirectCheckoutResult {
  orderId: string;
  orderNumber: string;
  totalAmount: string;
  currency: 'VND';
  paymentCode: string;
  expiresAt: string;
  qrUrl: string;
  pollUrl: string;
  bankAccount: {
    bankCode: string;
    accountNumber: string;
    accountHolder: string;
    transferContent: string;
  };
}
```

**Lưu ý:** API này đang bọc dữ liệu hai lớp. Sau `httpClient`, kết quả là `{ success, data: DirectCheckoutResult }`. Viết một hàm nhận cả hai dạng, để sau này backend sửa thì frontend không hỏng:

```ts
function unwrapDirectCheckout(
  res: DirectCheckoutResult | { data: DirectCheckoutResult },
): DirectCheckoutResult {
  return 'data' in res ? res.data : res;
}
```

### API kiểm tra thanh toán

`GET /orders/:orderId/payment-status`, cần đăng nhập:

```ts
interface PaymentStatusDto {
  orderId: string;
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  orderStatus: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED' | 'PARTIALLY_REFUNDED' | 'REFUNDED';
  paidAt?: string;
  expiresAt?: string;
  remainingSeconds?: number;
}
```

Xét lần lượt từ trên xuống:

| Điều kiện | Trạng thái trên trang |
|---|---|
| `paymentStatus = PAID` và `orderStatus = COMPLETED` | `SUCCEEDED` |
| `paymentStatus = PAID`, đơn chưa `COMPLETED` | `PREPARING_ACCOUNT` |
| `paymentStatus = FAILED` hoặc `orderStatus = CANCELLED` | `EXPIRED` |
| `paymentStatus = PENDING` | `WAITING_PAYMENT` |
| `paymentStatus = REFUNDED` | Chuyển sang trang chi tiết đơn |

### Cách làm

1. Giữ giao diện `OrderQrPaymentPage.tsx`, chỉ thay nguồn dữ liệu.
2. API kiểm tra thanh toán không trả thông tin ngân hàng. Lưu `DirectCheckoutResult` vào `storage` theo `orderId` để tải lại trang vẫn còn QR. Xóa khi đơn thành công, hết hạn hoặc khi đăng xuất. Không lưu mật khẩu tài khoản đã mua.
3. Nếu máy không còn dữ liệu QR mà đơn vẫn đang chờ, hiện: "Không tìm thấy mã QR trên thiết bị này. Vui lòng tạo đơn mới." Không tự dựng QR.
4. Hỏi trạng thái mỗi 3,5 giây như hiện tại. Đếm ngược theo `expiresAt`, không dùng `remainingSeconds` vì giá trị này có thể cũ vài giây.
5. Hết giờ trên máy khách thì khóa QR ngay, nhưng vẫn hỏi tới khi backend trả `PAID`, `FAILED` hoặc `CANCELLED`.
6. Giữ nguyên `Idempotency-Key` khi bấm lại sau lỗi mạng, như code hiện có.
7. Không xóa giỏ hàng khi tạo QR. Backend tự trừ món đã mua sau khi nhận tiền.
8. API lỗi thì hiện lỗi trong cửa sổ chọn cách thanh toán, không chuyển trang.
9. Sửa `saveQrAsPng`: ảnh QR nằm ở tên miền khác nên có thể không vẽ được lên canvas. Khi lỗi, mở ảnh ở tab mới; bỏ đoạn tải file `.svg`.
10. Ngân hàng hiển thị lấy từ `bankAccount.bankCode`.

**Xong khi:**
- Tìm `Demo`, `demo_`, `DemoPass`, `0000 1234` trong `src` không còn kết quả.
- Tắt backend rồi bấm thanh toán QR thì hiện lỗi, không hiện QR.
- Không tự chuyển tiền thật để thử. Nhờ chủ shop kiểm tra bước nhận tiền.

---

## T6. Ticket cho khách và form Liên hệ

**Vấn đề:** `ContactPage.tsx` báo "đã được ghi nhận" nhưng không gửi dữ liệu đi đâu.

### API, đều cần đăng nhập

| Method | API | Gửi lên | Nhận về |
|---|---|---|---|
| GET | `/tickets` | Query: `page`, `pageSize`, `status?` | `PaginatedResponse<Ticket>` |
| POST | `/tickets` | `subject` (tối đa 255 ký tự), `message` | `{ ticket: { id } }` |
| GET | `/tickets/:id` | Không | `{ ticket }`, không kèm tin nhắn |
| GET | `/tickets/:id/messages` | Query: `page`, `pageSize` (tối đa 100), `afterId?` | `PaginatedResponse<TicketMessage>`, cũ trước mới sau |
| POST | `/tickets/:id/messages` | `body` | `{ message: { id } }` |

Dùng lại kiểu `TicketMessage` và `TicketStatus` trong `src/common/models/admin.ts`.

### Cách làm

1. Tạo `src/common/apis/ticketApi.ts`, page `/tickets` (danh sách, nút tạo) và `/tickets/:ticketId` (hội thoại, ô trả lời). Bọc `RequireAuth` và `MainLayout`.
2. Khi đang mở hội thoại, hỏi tin mới mỗi 10 giây bằng `afterId` là ID tin cuối. Dừng khi ẩn tab. Không thêm trùng tin.
3. Ticket `CLOSED` thì khóa ô trả lời và ghi "Yêu cầu đã đóng".
4. Chưa làm tải ảnh lên vì backend chưa có API nhận file.
5. Form Liên hệ khi **đã đăng nhập**: chỉ còn tiêu đề và nội dung, gửi `POST /tickets`, xong chuyển tới ticket vừa tạo.
6. Form Liên hệ khi **chưa đăng nhập**: thay form bằng nút đăng nhập, giữ thông tin điện thoại, email.
7. Thêm "Hỗ trợ" vào menu tài khoản.
8. Giờ hỗ trợ trong trang đang ghi hai kiểu: 22:00 và 23:00. Hỏi chủ shop giờ đúng, không tự chọn.

---

## T7. Yêu thích, trang tài khoản, đăng xuất mọi thiết bị

| Method | API | Gửi lên | Nhận về |
|---|---|---|---|
| GET | `/favorites` | Không | `{ favorites: { id, productId, product, createdAt }[] }` |
| POST | `/favorites` | `productId` | `{ favorite: { id, productId } }` |
| DELETE | `/favorites/:productId` | Không | `{ deleted: boolean }` |
| POST | `/auth/logout-all` | Không | `{ revokedCount: number }` |

`product` gồm `{ id, name, slug, status }`, có thể là `null`, không có ảnh và giá.

1. Thêm nút tim ở thẻ sản phẩm và trang chi tiết. Khách chưa đăng nhập bấm vào thì chuyển sang đăng nhập rồi quay lại.
2. Page `/favorites`: muốn hiện ảnh và giá thì gọi `GET /products/:id`. Sản phẩm không còn bán thì hiện "Sản phẩm không còn bán" và nút bỏ thích.
3. Page `/account`: hiện email, tên, vai trò, trạng thái. Chỉ xem, vì backend chưa có API sửa.
4. Nút "Đăng xuất mọi thiết bị" ở `/account`: có xác nhận. Thành công thì xóa phiên trên máy và về trang đăng nhập. Lỗi thì báo lỗi, không báo thành công.

---

## T8. Làm lại form nhập kho và form sản phẩm

### Form nhập kho (`AdminInventoryPage.tsx`)

1. Thay ô dán mã phân loại bằng hai ô chọn: sản phẩm, rồi phân loại. Dùng API sản phẩm admin đang có.
2. Thay ô JSON bằng các ô: Tài khoản, Mật khẩu, 2FA (không bắt buộc), Email khôi phục (không bắt buộc).
3. Gửi `payload` với đúng tên trường: `{ username, password, twoFactor?, recoveryEmail? }`. Trang đơn hàng của khách đang đọc `username`, `password`, `twoFactor`.
4. Giữ `publicMetadata`: `followerCount`, `videoCount` (số nguyên từ 0), `niche` (tối đa 100 ký tự).
5. Khi sửa: backend không trả `payload` cũ. Để trống và ghi "Để trống nếu không đổi". Nếu nhập lại thì bắt buộc đủ tài khoản và mật khẩu, vì backend thay toàn bộ dữ liệu cũ.
6. Để phần JSON trong mục "Nâng cao", mặc định đóng. Chỉ gửi một nguồn: hoặc các ô, hoặc JSON.
7. Khi tạo mới, bỏ ô Trạng thái: API tạo không nhận trường `status`, kho mới luôn là `AVAILABLE`.
8. Không lưu hoặc ghi log mật khẩu ở trình duyệt.

### Form sản phẩm (`AdminCatalogPage.tsx`)

Thay ô "Category IDs, one per line" bằng danh sách tích chọn danh mục. Danh mục chính chỉ chọn được trong các danh mục đã tích.

---

## T9. Xóa code cũ

Tìm xem còn nơi nào dùng không, rồi xóa:
- `src/services/api.ts`
- `src/pages/packages/PackagesPage.tsx`
- `src/pages/seasons/SeasonsPage.tsx`

Không nhầm với `AdminPackagesPage` và `AdminSeasonsPage` đang dùng. Nếu còn nơi sử dụng, dừng lại và báo.

---

## 3. Chưa được làm, vì chờ backend

| Chức năng | Backend còn thiếu |
|---|---|
| Khách gửi bảo hành | Chi tiết đơn chưa trả `inventoryItemId`, trong khi API tạo bảo hành bắt buộc trường này. Danh sách đơn cũng không trả tài khoản đã giao, nên form phải gọi `GET /orders/:id` |
| Xem và chọn từng nick TikTok | Chưa có API danh sách nick cho khách |
| Nhập ảnh cho từng nick | API kho chưa nhận `previewImages` |
| Viết đánh giá nick | Cần mã nick; API đánh giá cũng chưa kiểm tra đơn đã thanh toán |
| Quên mật khẩu, đổi mật khẩu, sửa thông tin | Chưa có API |
| Mua không cần đăng nhập | Backend chưa gửi được OTP và chưa nhận đơn của khách vãng lai |

Không tự đoán hoặc giả lập các phần này.

## 4. Kiểm tra cuối

- [ ] `npm run build` và `npm run lint` không có lỗi.
- [ ] Mở từng trang khách và admin, không còn chữ tiếng Anh ngoài danh sách được giữ nguyên.
- [ ] Bộ lọc và form admin vẫn gửi giá trị tiếng Anh lên API.
- [ ] Không còn dữ liệu demo.
- [ ] Màn hình rộng 375px không vỡ giao diện.
- [ ] Tài khoản khách không vào được `/admin`.
- [ ] Báo rõ phần nào đã chạy với backend thật, phần nào mới kiểm tra bằng build.
