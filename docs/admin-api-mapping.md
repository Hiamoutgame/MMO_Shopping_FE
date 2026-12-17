# Mapping API quản trị cho Frontend

Ngày lập: 14/12/2026. Nguồn: code backend nhánh `feature/direct-payment`, frontend nhánh `dev` (gồm phần chưa commit). Lập bằng cách đọc code, chưa gọi API thật.

Phạm vi: **65 API quản trị backend đã có mà trang admin chưa gọi**, cùng page, hàm và trường dữ liệu cần làm.

## 1. Tổng quan và thứ tự làm

| Bước | Nghiệp vụ | Số API | Page | File API | Chờ backend? |
|---|---|---|---|---|---|
| 1 | Bảo hành / khiếu nại | 3 | Sửa `/admin/claims` | `warrantyApi.ts` | Một phần (B3, B4) |
| 2 | Cộng/trừ số dư khách | 1 | Nút ở `/admin/accounts` | `adminApi.ts` | Không |
| 3 | Đăng xuất mọi phiên | 1 | Nút ở `/admin/accounts` | `adminApi.ts` | Không |
| 4 | Admin tự cộng ví | 1 | Nút ở `/admin/finance` | `adminApi.ts` | Không |
| 5 | Ticket hỗ trợ | 4 | Sửa `/admin/tickets` (UI chat 2 cột kiểu Messenger) | `adminApi.ts` | Không (email khách: B3) |
| 6 | Nhật ký hoạt động | 1 | `/admin/activity-logs` | `adminApi.ts` | Không |
| 7 | Kết nối công cụ ngoài → **Partner API Integration** | Spec 007 (`/api/v1/partner/...`) | Làm lại `/admin/integrations` (cấp quyền Partner & scope, quản lý API Key, logs, tài liệu OpenAPI; bỏ CRUD tool cũ & bỏ retail sync) | `adminApi.ts` | **Có** (Spec 007) |
| 8 | Phạm vi và thống kê voucher | 5 *(bỏ seasons & packages)* | Thêm vào `/admin/vouchers` (ID tự sinh, placeholder Tên) | `adminApi.ts` | **Có** (B1, B2, B6) |
| 9 | ~~Mùa / sự kiện~~ **(RETIRED 15/12)** | ~~7~~ | **XÓA hoàn toàn `/admin/seasons` (FE + BE + DB)** | Gỡ bỏ | Gỡ BE + migration |
| 10 | ~~Gói sản phẩm~~ **(RETIRED 15/12)** | ~~6~~ | **XÓA hoàn toàn `/admin/packages` (FE + BE + DB)** | Gỡ bỏ | Gỡ BE + migration |
| 11 | Nhập hàng và giá vốn *(REFACTOR)* | Import `.txt`/`.xlsx` + Preset | Làm lại `/admin/purchase` & `/admin/inventory` cho **tài khoản TikTok**: upload `.txt`/`.xlsx`, Preview 5 dòng, map cột (`payload` / `publicMetadata` / `costPrice` / `ignore`), kiểm tra lệch cột, lưu Preset | `adminApi.ts` | **Có** (B8, Spec 005 FR-004) |
| 12 | Lợi nhuận | 3 | `/admin/profit` | `adminApi.ts` | **Có** (B1, B8) |
| 13 | ~~Bán thử sản phẩm~~ **(RETIRED 15/12)** | ~~10~~ | **XÓA hoàn toàn `/admin/test-campaigns` (FE + BE + DB)** | Gỡ bỏ | Gỡ BE + migration |

Đường dẫn page và tên hàm trong tài liệu là đề xuất, frontend đổi được. Method, đường dẫn API và tên trường là theo code backend, phải giữ đúng.

## 2. Quy ước chung

- Base URL là `/api/v1` (hoặc `VITE_API_BASE_URL`). Các đường dẫn bên dưới **không** ghi lại tiền tố này.
- Dùng `httpClient` ở `src/common/apis/httpClient.ts`. Không dùng `src/services/api.ts`: file đó gọi sai method và đường dẫn (ví dụ `PUT` thay cho `PATCH`).
- Mọi API ở đây cần token `ADMIN`. `401`: chưa đăng nhập. `403`: không phải admin.
- Response chuẩn là `{ success, data, message, errorCode }`; `httpClient` trả sẵn phần `data`.
- `Paged<T>` = `PaginatedResponse<T>`: `{ items, total, page, pageSize, totalPages }`. Query `page` mặc định 1, `pageSize` mặc định 20, tối đa 100.
- Tiền là **chuỗi**, ví dụ `"50000.0000"`. Không gửi `number`.
- Ngày giờ là chuỗi ISO 8601.
- Backend **từ chối trường thừa** trong body và query (`400`). Chỉ gửi đúng trường liệt kê; bỏ trường rỗng thay vì gửi `""`.
- `Idempotency-Key`: tạo một UUID khi mở form và giữ nguyên khi bấm lại sau lỗi mạng. Chỉ tạo key mới cho giao dịch mới.
- Dấu `?` là không bắt buộc.
- **Quy ước UI/UX bổ sung (15/12/2026):**
  - **Không hiển thị chữ `SePay`** ở bất kỳ trang nào phía khách (non-admin); chỉ giữ trong `/admin/*` và mã enum/API nội bộ (`BIZ-UI-05`).
  - **Hiển thị ID rút gọn:** mọi ID tạo tự động trên UI hiển thị dạng `5 ký tự đầu + .... + 4 ký tự cuối` (ví dụ `tktok_...._qWZt`), có nút copy full ID khi cần (`BIZ-UI-04`).
  - **Không hiển thị đồng thời Lỗi và Trống:** mọi trang admin phải rẽ nhánh `loading ? <AdminLoading /> : error ? <AdminError /> : items.length === 0 ? <AdminEmpty /> : <List />` (sửa lỗi đang xảy ra ở `AdminOrdersPage.tsx`, `BIZ-UI-07`).
  - **Kho hàng** tại `/admin/inventory` gồm Tồn kho và Sản phẩm & phân loại. Đường dẫn cũ `/admin/catalog` chuyển về kho. Dịch vụ `buff-*` vẫn thuộc `/admin/buff`. Xem [mẫu API ảnh và mô tả](inventory-product-media.md).

**Cột "Dạng trả về":**

| Ký hiệu | Nghĩa | `httpClient` hiện tại |
|---|---|---|
| CHUẨN | Có `{ success, data }` | Dùng được ngay |
| THÔ | Trả thẳng object hoặc mảng | Trả `undefined`, **mất dữ liệu** |
| RỖNG | Không có body | **Báo lỗi dù backend đã làm xong** |

## 3. Việc backend cần sửa trước

| Mã | Vấn đề | Ảnh hưởng | Đề xuất |
|---|---|---|---|
| B1 | 39 API trả dạng THÔ | Frontend nhận `undefined` | Bọc bằng `createApiResponse` |
| B2 | 8 API trả dạng RỖNG | Frontend báo lỗi giả, admin dễ bấm lại | Trả `createApiResponse({ deleted: true })` hoặc tương đương |
| B3 | Bảo hành và ticket chỉ trả ID, không có email khách, mã đơn, tên sản phẩm, hạn bảo hành | Không hiện đủ các cột trang Khiếu nại đang có | Trả kèm `account`, `order`, `orderItem` |
| B4 | Bảo hành không có cách xử lý "đã chuyển tiền"; không có `GET /admin/orders/:id/cashflow` | Nút "Đã chuyển tiền" và bảng dòng tiền không có API thật | Chốt nghiệp vụ rồi thêm API, hoặc bỏ khỏi giao diện |
| B5 | `GET /admin/integration-endpoints?active=false` bị hiểu thành `true` | Lọc "đang tắt" ra kết quả sai | Sửa cách đổi kiểu `active` trong DTO |
| B6 | Checkout không đọc phạm vi voucher và không ghi lượt dùng vào bảng coupon | Gắn sản phẩm cho voucher không giới hạn được đơn thật; thống kê không phản ánh đơn thật | Nối checkout với module coupon trước khi mở tính năng |
| B7 | `GET /packages` không trả sản phẩm trong gói, `applicableRoles`, `sortOrder` | Form sửa không điền lại được dữ liệu cũ | Thêm API chi tiết cho admin |
| B8 | Đơn hàng không tự tạo bản ghi lợi nhuận; spec 005 đã chốt giá vốn theo từng nick | Trang lợi nhuận trống; nhập hàng theo lô có thể bị thay thế | Chốt hướng trước khi làm giao diện |

## 4. Bảng API chi tiết

### 4.1 Bảo hành / khiếu nại (spec 003 US5)

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 1 | GET | `/admin/warranty-claims` | `listAdminClaims` (sửa) | Query: `page?`, `pageSize?`, `status?`, `accountId?` | `Paged<AdminWarrantyClaim>` | CHUẨN |
| 2 | GET | `/admin/warranty-claims/:id` | `getAdminClaim` | Không | `{ warrantyClaim: AdminWarrantyClaim }` | CHUẨN |
| 3 | PATCH | `/admin/warranty-claims/:id` | `resolveAdminClaim` (sửa) | `status`, `reason?`, `replacementInventoryItemId?` (UUID) | `{ warrantyClaim: { id, status } }` | CHUẨN |

**Đổi từ code hiện tại:**

| Hiện tại ở frontend | Đúng theo backend |
|---|---|
| `GET /admin/claims` | `GET /admin/warranty-claims` |
| `GET /admin/claims/:id` | `GET /admin/warranty-claims/:id` |
| `POST /admin/claims/:id/resolve` | `PATCH /admin/warranty-claims/:id` |
| Trạng thái `PENDING` | `REQUESTED` |
| Trạng thái `RESOLVED` | `FULFILLED` |
| `APPROVED`, `REJECTED`, `CANCELLED` | Giữ nguyên |
| `{ action: 'REJECT', rejectionReason }` | `{ status: 'REJECTED', reason }` |
| `{ action: 'REPLACE_ACCOUNT', replacementInventoryItemId, replacementAccountLabel }` | `{ status: 'FULFILLED', replacementInventoryItemId }` |
| `{ action: 'BANK_TRANSFER', transferAmount }` | Chưa có (B4) |
| Duyệt nhưng chưa xử lý xong | `{ status: 'APPROVED' }` |
| Query `search` | Chưa có, gửi lên sẽ bị `400` |

**Map trường hiển thị:**

| Trường frontend | Trường backend |
|---|---|
| `id`, `orderItemId`, `createdAt`, `updatedAt` | Cùng tên |
| `description` | `reason` (chữ tự do, không phải mã `CANNOT_LOGIN`...) |
| `rejectionReason` | `adminNote` khi `status = REJECTED` |
| `customerEmail`, `customerName` | Tạm lấy từ `GET /admin/accounts/:id` theo `accountId` (`email`, `name`) |
| `claimNumber`, `orderNumber`, `orderId`, `productName`, `variantName`, `paidAmount`, `paymentMethod`, `warrantyExpiresAt`, `accountUsername`, `timeline` | Chưa có (B3) |

Quy tắc:
- `FULFILLED` bắt buộc có nick thay thế đang `AVAILABLE`, nếu không sẽ lỗi `400` hoặc `409`.
- Đơn đã `FULFILLED`, `REJECTED`, `CANCELLED` thì không đổi được nữa (`409`).
- Response của PATCH chỉ có `id` và `status`, cần tải lại chi tiết sau khi lưu.
- **Phải gỡ dữ liệu mẫu:** `SEED_CLAIMS` và các nhánh `isFallbackEligible` trong `warrantyApi.ts`, `FALLBACK_STOCK` trong `AdminClaimResolveModal.tsx`. Hiện khi lỗi 404 hoặc mất mạng, giao diện vẫn báo thành công.
- Phía khách cùng lỗi: đang gọi `/warranties`, backend là `GET/POST /warranty-claims` và `GET /warranty-claims/:id`. Backend chưa có API khách tự hủy.

### 4.2 Tài khoản và ví (spec 005 US2, US5)

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 4 | POST | `/admin/accounts/:id/balance-adjustments` | `adminFinanceApi.adjustBalance` | Header `Idempotency-Key`. Body: `direction` (`CREDIT`/`DEBIT`), `amount`, `reason` (5–500 ký tự) | `{ walletTransaction: AdminLedger }` | CHUẨN |
| 5 | POST | `/admin/accounts/:id/revoke-sessions` | `adminIdentityApi.revokeSessions` | Không | `{ revokedCount: number }` | CHUẨN |
| 6 | POST | `/admin/wallet/credit` | `adminFinanceApi.creditOwnWallet` | Header `Idempotency-Key` (1–100 ký tự). Body: `amount` (số nguyên VND dạng chuỗi, tối đa 13 chữ số) | `{ walletTransaction: AdminLedger }` | CHUẨN |

Quy tắc:
- API 4: `amount` lớn hơn 0, tối đa 4 số thập phân. Trừ quá số dư trả `422 INSUFFICIENT_FUNDS`.
- API 4: cần hộp xác nhận ghi rõ email khách, cộng hay trừ, số tiền. Danh sách tài khoản chưa trả số dư; sau khi lưu, hiện `balanceAfter`.
- API 5: cần xác nhận. Nếu admin chọn chính mình thì phiên hiện tại cũng bị thu hồi.
- API 6: chỉ cộng vào ví của admin đang đăng nhập, không chọn được người nhận.

### 4.3 Ticket hỗ trợ (spec 003 US4 — Cập nhật Chặng 2: 15/12/2026)

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 7 | GET | `/admin/tickets` | `adminSupportApi.tickets` | Query: `page?`, `pageSize?`, `status?`, `accountId?`, `search?` | `Paged<AdminTicket>` (kèm `account: { id, email, displayName }`, không kèm `messages`) | CHUẨN |
| 8 | GET | `/admin/tickets/:id` | `adminSupportApi.ticket` | Không | `{ ticket: AdminTicket }` kèm `account` và `messages` (sắp xếp `createdAt ASC`) | CHUẨN |
| 9 | POST | `/admin/tickets/:id/reply` | `adminSupportApi.reply` | `body`, `attachments?` (mảng object) | `{ message: { id } }` | CHUẨN |
| 10 | PATCH | `/admin/tickets/:id/status` | `adminSupportApi.updateStatus` | `status`, `reason?` | `{ ticket: { id, status } }` | CHUẨN |

Chuyển trạng thái hợp lệ (sai thì `409`):

| Từ | Sang được |
|---|---|
| `OPEN` | `PENDING_ADMIN`, `PENDING_USER`, `RESOLVED`, `CLOSED` |
| `PENDING_ADMIN` | `PENDING_USER`, `RESOLVED`, `CLOSED` |
| `PENDING_USER` | `PENDING_ADMIN`, `RESOLVED`, `CLOSED` |
| `RESOLVED` | `OPEN`, `PENDING_ADMIN`, `CLOSED` |
| `CLOSED` | `OPEN` |

Quy tắc:
- Trả lời xong, ticket tự chuyển sang `PENDING_USER`. Ticket `CLOSED` không trả lời được (`409`).
- `GET /admin/tickets` đã trả sẵn `account: { id, email, displayName }` và hỗ trợ `search?` (`subject`, `account.email`, `account.name`, `ticket.id`), không còn gọi N+1 `GET /admin/accounts/:id`.
- **Giao diện chat 2 cột kiểu Messenger (`AdminTicketsPage.tsx`):**
  - Cột trái: ô tìm kiếm (`search`, debounce 300ms) + filter pills lọc trạng thái (`Tất cả`, `Mở`, `Chờ admin`, `Chờ khách`, `Đã giải quyết`, `Đã đóng`) + danh sách hội thoại kèm avatar chữ cái đầu, `StatusBadge`, `<ShortId />`.
  - Cột phải: header hiển thị avatar, tên/email khách và **dropdown `<select>` đổi trạng thái trực tiếp ngay cạnh tên khách** (chọn là gọi `PATCH /admin/tickets/:id/status` ngay, bỏ nút "Cập nhật trạng thái" riêng).
  - Không dùng polling/realtime — hiển thị rõ nút **"Tải tin nhắn"** cùng thông báo ngắn cho admin biết cần bấm để xem phản hồi mới từ khách.
- Khách cũng chưa có trang gửi ticket. API khách đã có: `GET/POST /tickets`, `GET /tickets/:id`, `GET/POST /tickets/:id/messages`.

### 4.4 Nhật ký hoạt động (spec 005 US3)

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 11 | GET | `/admin/activity-logs` | `adminIdentityApi.activityLogs` | Query: `page?`, `pageSize?`, `action?`, `accountId?`, `ip?`, `from?`, `to?` | `Paged<ActivityLog>` | CHUẨN |

Quy tắc:
- Khác Audit logs: đây là hành động của người dùng, Audit logs là thao tác của admin.
- Backend mới ghi `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`. Các giá trị khác lọc được nhưng chưa có dữ liệu.
- `ip` phải khớp chính xác. `accountId` có thể `null`.

### 4.5 Kết nối Partner API V1 *(Cập nhật Chặng 4 — Spec 007 — 15/12/2026)*

> **Nghiệp vụ chuẩn (`BIZ-UI-08`):** Không dùng CRUD `/admin/integration-endpoints` hay `retail sync` nữa. Trang `/admin/integrations` chuyển hoàn toàn sang quản lý **Partner API V1** (cấp quyền cho tài khoản `USER`, giới hạn IP/rate limit, quản lý/thu hồi API Key, nhật ký request, báo cáo doanh thu đối tác), kết hợp cổng tự quản lý cho khách hàng tại `/account/api`.

**API Quản trị Partner (`/admin/partners/*` — `adminPartnerApi`):**

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 12 | GET | `/admin/partners` | `adminPartnerApi.partners` | Query: `page?`, `pageSize?`, `enabled?`, `search?` | `Paged<AdminPartnerAccessDto>` | CHUẨN |
| 13 | PUT | `/admin/partners/:accountId/access` | `adminPartnerApi.updateAccess` | `enabled`, `allowedScopes?`, `ipWhitelist?`, `rateLimitPerMinute?`, `maxActiveKeys?`, `note?` | `{ access: AdminPartnerAccessDto }` | CHUẨN |
| 14 | GET | `/admin/partners/keys` | `adminPartnerApi.keys` | Query: `page?`, `pageSize?`, `accountId?`, `isActive?` | `Paged<AdminPartnerKeyDto>` | CHUẨN |
| 15 | POST | `/admin/partners/keys/:id/revoke` | `adminPartnerApi.revokeKey` | `{ reason? }` | `{ revoked: true, keyId }` | CHUẨN |
| 16 | GET | `/admin/partners/logs` | `adminPartnerApi.logs` | Query: `page?`, `pageSize?`, `accountId?`, `apiKeyId?`, `statusCode?`, `from?`, `to?` | `Paged<PartnerRequestLogDto>` | CHUẨN |
| 17 | GET | `/admin/partners/report` | `adminPartnerApi.report` | Query: `accountId?`, `from?`, `to?` | `AdminPartnerReportDto` | CHUẨN |

**API Cổng Partner phía User (`/me/*` & `/partner/docs` — `mePartnerApi`):**

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 18a | GET | `/me/partner/access` | `mePartnerApi.getAccess` | Không | `{ access: MyPartnerAccessDto }` | CHUẨN |
| 18b | PUT | `/me/partner/ip-whitelist` | `mePartnerApi.updateIpWhitelist` | `{ ipWhitelist: string[] }` | `{ access: MyPartnerAccessDto }` | CHUẨN |
| 18c | GET / POST | `/me/api-keys` | `mePartnerApi.listKeys` / `createKey` | Tạo: `{ name, scopes?, expiresAt? }` | `{ items }` / `{ key, apiKey }` | CHUẨN |
| 18d | POST | `/me/api-keys/:id/rotate` | `mePartnerApi.rotateKey` | Không | `{ key, revokedKeyId, apiKey }` | CHUẨN |
| 18e | POST | `/me/api-keys/:id/revoke` | `mePartnerApi.revokeKey` | Không | `{ revoked: true, keyId }` | CHUẨN |
| 18f | GET | `/me/partner/orders` | `mePartnerApi.listOrders` | Query: `page?`, `pageSize?`, `status?`, `partnerReference?` | `Paged<PartnerOrderDto>` | CHUẨN |
| 18g | GET | `/me/partner/logs` | `mePartnerApi.listLogs` | Query: `page?`, `pageSize?`, `apiKeyId?`, `statusCode?`, `from?`, `to?` | `Paged<PartnerRequestLogDto>` | CHUẨN |
| 18h | GET | `/partner/docs` | `mePartnerApi.getDocs` | Không (public OpenAPI 3.0.3 JSON) | `PartnerOpenApiSpec` | CHUẨN |

Quy tắc:
- Backend chỉ trả chuỗi plaintext `apiKey` **đúng 1 lần** khi `createKey` hoặc `rotateKey`; FE hiển thị trong modal `<CopyableField />` kèm cảnh báo lưu trữ ngay, không lưu vào `localStorage`/`sessionStorage`.
- Chỉ cấp quyền Partner API V1 cho tài khoản có role `USER` (BE trả `400`/`409` nếu cấp cho `ADMIN`).
- Các thay đổi nguy hiểm (tạm khóa quyền đối tác, xoay key, thu hồi key) đều yêu cầu xác nhận qua `ConfirmDialog`.
- Customer Partner Portal đặt tại `/account/api` (`PartnerApiPage.tsx`), gắn liên kết từ `/account` (`AccountPage.tsx`).

### 4.6 Phạm vi và thống kê voucher *(Cập nhật Chặng 1: 15/12/2026)*

> Đã gỡ bỏ phạm vi `seasons` và `packages`; chỉ giữ phạm vi theo `products`. BE đã bọc `createApiResponse` cho tất cả endpoint còn giữ (`CHUẨN`), FE gọi qua `httpClient.get` / `httpClient.patch`.

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 19 | GET | `/coupons/:voucherId/stats` | `adminCouponApi.stats` | Không | `{ totalUsage, uniqueUsers, totalDiscount, averageDiscount }` | CHUẨN |
| 20 | GET | `/coupons/usage` | `adminCouponApi.usage` | Query: `voucherId?` hoặc `accountId?` | `CouponUsage[]` | CHUẨN |
| 21 | POST | `/coupons/usage` | Không cần làm giao diện | `voucherId`, `accountId`, `orderId`, `discountAmount` | `CouponUsage` | CHUẨN |
| 22 | GET | `/coupons/:voucherId/products` | `adminCouponApi.products` | Không | `{ id, voucherId, productId, product }[]` | CHUẨN |
| 23 | PATCH | `/coupons/:voucherId/products` | `adminCouponApi.setProducts` | `productIds: string[]` | `{ updated: true }` | CHUẨN |

Quy tắc:
- `voucherId` là `id` của voucher ở `/admin/vouchers`.
- PATCH **thay toàn bộ** danh sách cũ; gửi `[]` là bỏ giới hạn.
- API 20: không có `voucherId` và `accountId` thì trả mảng rỗng. Có cả hai thì chỉ lọc theo `accountId`.
- API 21 tăng số lượt đã dùng của voucher, không đặt nút cho admin bấm tay.

### 4.7 ~~Mùa / sự kiện~~ *(ĐÃ GỠ BỎ Chặng 1 — 15/12/2026)*

> Đã gỡ hoàn toàn ở FE (`AdminSeasonsPage`, route `/admin/seasons`, `adminSeasonApi`, `seasonId` trong voucher/purchase/profit/buff) và BE (`seasons` module).

### 4.8 ~~Gói sản phẩm~~ *(ĐÃ GỠ BỎ Chặng 1 — 15/12/2026)*

> Đã gỡ hoàn toàn ở FE (`AdminPackagesPage`, route `/admin/packages`, `adminPackageApi`, phạm vi voucher theo packages) và BE (`packages` module). *(Lưu ý: `AdminBuffPackageModal` / `AdminChungSucPage` là dịch vụ Buff tương tác, vẫn giữ nguyên.)*

### 4.9 Nhập hàng TikTok, Preset & Giá vốn *(Cập nhật Chặng 3: 15/12/2026)*

> **Nghiệp vụ chuẩn (`BIZ-UI-03`):**
> - `/admin/inventory` và `/admin/purchase` **chỉ thao tác với Sản phẩm TikTok** (lọc ẩn/chặn `buff-*`).
> - Luồng **Import tài khoản TikTok từ file `.txt` / `.xlsx` có Column Mapping & Preset** (`InventoryBulkImportModal.tsx`):
>   - `.txt`: chọn delimiter (`|`, `:`, `;`, `,`, `Tab`, tự nhập) + checkbox *"Dòng đầu là tiêu đề/ghi chú"*. `.xlsx`: đọc bằng `read-excel-file/browser` (chọn sheet nếu có nhiều sheet).
>   - Preview 5 dòng đầu + map từng cột vào 4 nhóm: `payload` (mã hóa: `username`, `password`, `email`, `emailPassword`, `2fa`, `cookie`, hoặc tùy chỉnh), `publicMetadata` (công khai: `followerCount`, `videoCount`, `niche`, `engagementRate` — chặn trường nhạy cảm `BIZ-09` / `BIZ-TIKTOK-02`), `costPrice` (cột giá vốn hoặc 1 giá vốn chung `defaultCostPrice`), `ignore`.
>   - Lưu/cập nhật/xóa **Preset nguồn hàng** để tái sử dụng mapping.
>   - Kiểm tra lệch số cột & sửa inline hoặc bỏ qua dòng lỗi trước khi gọi preview/import; `POST /admin/inventory-items/import` gửi kèm `Idempotency-Key`.

**API Kho hàng TikTok & Import / Preset (CHUẨN):**

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 40a | GET/POST/PATCH | `/admin/inventory-items` | `adminInventoryApi.items/create/update` | Thêm `costPrice?` (decimal string `>= 0`) | `{ inventoryItem }` / `Paged` kèm `costPrice` | CHUẨN |
| 40b | POST | `/admin/inventory-items/import/preview` | `adminInventoryApi.previewImport` | `productVariantId`, `rows`, `expectedColumnCount?`, `columnMappings`, `defaultCostPrice?` | `{ totalRows, validCount, errorCount, expectedColumnCount, canImport, previewRows, errorRows }` | CHUẨN |
| 40c | POST | `/admin/inventory-items/import` | `adminInventoryApi.bulkImport` | Header `Idempotency-Key`. Body như preview + `presetId?` | `{ importedCount, productVariantId, items }` | CHUẨN |
| 40d | GET | `/admin/inventory/import-presets` | `adminInventoryApi.importPresets` | Query: `page?`, `pageSize?`, `fileType?`, `search?` | `Paged<InventoryImportPreset>` | CHUẨN |
| 40e | POST | `/admin/inventory/import-presets` | `adminInventoryApi.createImportPreset` | `name`, `sourceName?`, `fileType`, `config` | `{ preset: InventoryImportPreset }` | CHUẨN |
| 40f | PATCH | `/admin/inventory/import-presets/:id` | `adminInventoryApi.updateImportPreset` | `name?`, `sourceName?`, `fileType?`, `config?` | `{ preset: InventoryImportPreset }` | CHUẨN |
| 40g | DELETE | `/admin/inventory/import-presets/:id` | `adminInventoryApi.deleteImportPreset` | Không | `{ deleted: true }` | CHUẨN |

**API Lô nhập & Bậc giá vốn cũ (giữ `*Raw`):**

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 41 | POST | `/purchase/batches` | `adminPurchaseApi.createBatch` | `productId`, `batchNumber`, `quantity` (≥1), `costPerUnit`, `purchaseDate`, `supplier?`, `notes?` | `PurchaseBatch` | THÔ |
| 42 | GET | `/purchase/batches` | `adminPurchaseApi.batches` | Query: `productId?` | `PurchaseBatch[]` | THÔ |
| 43 | GET | `/purchase/batches/:id` | `adminPurchaseApi.batch` | Không | `PurchaseBatch` | THÔ |
| 44 | PATCH | `/purchase/batches/:id` | `adminPurchaseApi.updateBatch` | `batchNumber?`, `quantity?`, `costPerUnit?`, `supplier?`, `purchaseDate?`, `notes?` | `PurchaseBatch` | THÔ |
| 45 | DELETE | `/purchase/batches/:id` | `adminPurchaseApi.removeBatch` | Không | Không có body | RỖNG |
| 46 | POST | `/purchase/cost-tiers` | `adminPurchaseApi.createCostTier` | `productId`, `quantityFrom` (≥1), `costPerUnit`, `quantityTo?` | `CostTier` | THÔ |
| 47 | GET | `/purchase/cost-tiers` | `adminPurchaseApi.costTiers` | Query: `productId?` | `CostTier[]` | THÔ |
| 48 | GET | `/purchase/cost-tiers/:id` | `adminPurchaseApi.costTier` | Không | `CostTier` | THÔ |
| 49 | PATCH | `/purchase/cost-tiers/:id` | `adminPurchaseApi.updateCostTier` | `quantityFrom?`, `quantityTo?`, `costPerUnit?`, `isActive?` | `CostTier` | THÔ |
| 50 | DELETE | `/purchase/cost-tiers/:id` | `adminPurchaseApi.removeCostTier` | Không | Không có body | RỖNG |
| 51 | GET | `/purchase/cost-calculations` | `adminPurchaseApi.calculateCost` | Query bắt buộc: `productId`, `quantity` | `{ cost }` (giá vốn **mỗi đơn vị**) | THÔ |
| 52 | GET | `/purchase/products/:productId/average-cost` | `adminPurchaseApi.averageCost` | Không | `{ averageCost }` | THÔ |

Quy tắc: danh sách `/purchase/*` không phân trang. `totalCost` do backend tính, không gửi lên. Cả `inventory` và `purchase` đều chặn `buff-*` (`NON_TIKTOK_PRODUCT_NOT_ALLOWED`).

### 4.10 Lợi nhuận *(Cập nhật Chặng 1: 15/12/2026)*

> Đã gỡ `seasonId`. BE đã bọc `createApiResponse` cho các endpoint còn giữ (`CHUẨN`), FE gọi qua `httpClient.get` / `httpClient.post`.

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 53 | POST | `/analytics/profit-records` | `adminAnalyticsApi.createProfitRecord` | `orderId`, `productId`, `quantity` (≥1), `revenue`, `cost` | `ProfitRecord` | CHUẨN |
| 54 | GET | `/analytics/profit-records` | `adminAnalyticsApi.profitRecords` | Query: `productId?` | `ProfitRecord[]` | CHUẨN |
| 55 | GET | `/analytics/profit-summary` | `adminAnalyticsApi.profitSummary` | Query: `startDate?`, `endDate?` | `{ totalRevenue, totalCost, totalProfit, averageMargin, recordCount }` | CHUẨN |

Quy tắc: `profit` và `profitMargin` do backend tính. Backend còn nhận `sellerId` nhưng role seller đã ngừng, không dùng.

### 4.11 ~~Bán thử sản phẩm~~ *(ĐÃ GỠ BỎ Chặng 1 — 15/12/2026)*

> Đã gỡ hoàn toàn ở FE (`AdminTestCampaignsPage`, route `/admin/test-campaigns`, `adminAnalyticsApi.*Test*`) và BE (`ProductTestCampaign` / `/analytics/test-campaigns*`).

## 5. Kiểu dữ liệu TypeScript

`Money` và `PaginatedResponse` lấy từ `src/common/models/common.ts`.

```ts
export type WarrantyClaimStatus =
  | 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'FULFILLED' | 'CANCELLED';

export interface AdminWarrantyClaim {
  id: string;
  accountId: string;
  orderItemId: string;
  originalInventoryItemId: string;
  replacementInventoryItemId: string | null;
  status: WarrantyClaimStatus;
  reason: string;
  adminNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminLedger {
  id: string;
  walletId: string;
  orderId: string | null;
  paymentTransactionId: string | null;
  type: 'CREDIT' | 'DEBIT';
  amount: Money;
  balanceBefore: Money;
  balanceAfter: Money;
  status: string;
  purpose: string;
  description: string | null;
  reason: string | null;
  createdByAccountId: string | null;
  refType: string | null;
  refId: string | null;
  createdAt: string;
}

export type TicketStatus =
  | 'OPEN' | 'PENDING_ADMIN' | 'PENDING_USER' | 'RESOLVED' | 'CLOSED';

export interface TicketMessage {
  id: string;
  ticketId: string;
  senderAccountId: string | null;
  senderType: 'USER' | 'ADMIN' | 'SYSTEM';
  body: string;
  attachments: Record<string, unknown>[] | null;
  createdAt: string;
}

export interface AdminTicketAccountSummary {
  id: string;
  email: string;
  displayName: string | null;
}

export interface AdminTicket {
  id: string;
  accountId: string;
  account?: AdminTicketAccountSummary | null;
  subject: string;
  status: TicketStatus;
  lastMessageAt: string | null;
  metadata: Record<string, unknown> | null;
  messages?: TicketMessage[]; // chỉ có ở API chi tiết
  createdAt: string;
  updatedAt: string;
}

export type ActivityAction =
  | 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGOUT' | 'PURCHASE' | 'DEPOSIT'
  | 'PASSWORD_CHANGED' | 'PROFILE_UPDATED' | 'IP_AUTO_BLOCKED' | 'ACCOUNT_AUTO_LOCKED';

export interface ActivityLog {
  id: string;
  accountId: string | null;
  action: ActivityAction;
  ipAddress: string | null;
  userAgent: string | null;
  refType: string | null;
  refId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export type IntegrationAuthType = 'NONE' | 'API_KEY' | 'BEARER_TOKEN' | 'HMAC';

export interface IntegrationEndpoint {
  id: string;
  code: string;
  name: string;
  baseUrl: string;
  submitPath: string;
  callbackPath: string | null;
  authType: IntegrationAuthType;
  credentialsConfigured: boolean;
  secretKeyVersion: number;
  timeoutMs: number;
  priority: number;
  active: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationTestResult {
  id: string;
  ok: boolean;
  statusCode: number | null;
  latencyMs: number;
  error?: string;
}

export interface CouponUsage {
  id: string;
  voucherId: string;
  accountId: string;
  orderId: string;
  discountAmount: Money;
  usedAt: string;
}

export interface PurchaseBatch {
  id: string;
  productId: string;
  batchNumber: string;
  quantity: number;
  costPerUnit: Money;
  totalCost: Money;
  supplier: string | null;
  purchaseDate: string;
  notes: string | null;
}

export interface CostTier {
  id: string;
  productId: string;
  quantityFrom: number;
  quantityTo: number | null;
  costPerUnit: Money;
  isActive: boolean;
}

export interface ProfitRecord {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  revenue: Money;
  cost: Money;
  profit: Money;
  profitMargin: string;
  recordedAt: string;
}

export interface AdminOrderDto {
  id: string;
  accountId: string;
  voucherId: string | null;
  orderNumber: string;
  orderType: string;
  paymentMethod?: 'WALLET' | 'SEPAY_DIRECT' | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  email?: string | null;
  paymentCode?: string | null;
  paidAt?: string | null;
  deliveredAt?: string | null;
  expiresAt?: string | null;
  subtotal: Money;
  discountAmount: Money;
  totalAmount: Money;
  refundedAmount: Money;
  currency: string;
  placedAt: string;
  items: AdminOrderItemDto[];
}
```

## 6. Bổ sung cho page đã có

Các API này frontend đã gọi, chỉ thiếu trường.

| Page | API đang dùng | Cần thêm / Đã đồng bộ |
|---|---|---|
| Đơn hàng (Chặng 1) | `GET /admin/orders`, `GET /admin/orders/:id` | Bổ sung `paymentMethod`, `paidAt`, `email`, `deliveredAt`, `expiresAt`, `paymentCode`; query thêm `search?`, `paymentStatus?`, `paymentMethod?`. |
| Chung sức, yêu cầu | `PATCH /campaigns/requests/:requestId/status` | `completedQuantity?`, `failedQuantity?` |
| Chung sức, campaign | `POST /campaigns`, `PATCH /campaigns/:id` | Gỡ `seasonId`; `completionConditions?` (object) |
| Tài chính, sổ ví | `GET /admin/wallet-ledgers` | Query `purpose?`, ví dụ `ADMIN_ADJUSTMENT` |
| Tài chính, SePay | `POST /admin/payments/sepay/sync` | Cho chọn `sinceHours`, hiện cố định 24 |
| Dashboard | `GET /admin/dashboard/overview` | Hiện thêm `last24Hours`, đã có sẵn trong response |

## 7. File cần sửa và điều kiện xong

| File trong `src/` | Việc cần làm |
|---|---|
| `common/const/apiPath.ts` | Thêm đường dẫn; sửa `ADMIN.CLAIMS*`, `WARRANTIES*` |
| `common/models/admin.ts`, `common/models/warranty.ts` | Thêm kiểu ở mục 5, sửa trạng thái bảo hành |
| `common/apis/adminApi.ts`, `common/apis/warrantyApi.ts` | Thêm hàm ở mục 4, gỡ dữ liệu mẫu |
| `pages/admin/` | Thêm page mới |
| `routes/lazyComponents.ts`, `routes/index.tsx` | Khai báo page, bọc `RequireAdmin` và `AdminLayout` |
| `layouts/AdminLayout.tsx` | Thêm menu |

Dùng lại `AdminForm`, `AdminModal`, `AdminState`, `ConfirmDialog`, `Pagination`, `StatusBadge`.

Mỗi page coi là xong khi:

- [ ] Có trạng thái đang tải, trống, lỗi và nút thử lại.
- [ ] Nút gửi bị khóa khi đang xử lý.
- [ ] Có xác nhận trước khi xóa, cộng/trừ tiền, thu hồi phiên.
- [ ] Không tự chuyển sang dữ liệu mẫu khi API lỗi.
- [ ] Đã thử với backend thật bằng tài khoản `ADMIN` và `USER` (`USER` phải bị chặn).
