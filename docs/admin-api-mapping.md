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
| 5 | Ticket hỗ trợ | 4 | Mới: `/admin/tickets` | `adminApi.ts` | Không (email khách: B3) |
| 6 | Nhật ký hoạt động | 1 | Mới: `/admin/activity-logs` | `adminApi.ts` | Không |
| 7 | Kết nối tool ngoài | 7 | Mới: `/admin/integrations` | `adminApi.ts` | Riêng bộ lọc (B5) |
| 8 | Phạm vi và thống kê voucher | 9 | Thêm vào `/admin/vouchers` | `adminApi.ts` | **Có** (B1, B2, B6) |
| 9 | Mùa / sự kiện | 7 | Mới: `/admin/seasons` | `adminApi.ts` | **Có** (B1, B2) |
| 10 | Gói sản phẩm | 6 | Mới: `/admin/packages` | `adminApi.ts` | **Có** (B1, B2, B7) |
| 11 | Nhập hàng và giá vốn | 12 | Mới: `/admin/purchase` | `adminApi.ts` | **Có** (B1, B2, B8) |
| 12 | Lợi nhuận | 3 | Mới: `/admin/profit` | `adminApi.ts` | **Có** (B1, B8) |
| 13 | Bán thử sản phẩm | 10 | Mới: `/admin/test-campaigns` | `adminApi.ts` | **Có** (B1, B2) |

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

### 4.3 Ticket hỗ trợ (spec 003 US4)

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 7 | GET | `/admin/tickets` | `adminSupportApi.tickets` | Query: `page?`, `pageSize?`, `status?`, `accountId?` | `Paged<AdminTicket>` (không kèm `messages`) | CHUẨN |
| 8 | GET | `/admin/tickets/:id` | `adminSupportApi.ticket` | Không | `{ ticket: AdminTicket }` kèm `messages` | CHUẨN |
| 9 | POST | `/admin/tickets/:id/reply` | `adminSupportApi.reply` | `body`, `attachments?` (mảng object) | `{ message: { id } }` | CHUẨN |
| 10 | PATCH | `/admin/tickets/:id/status` | `adminSupportApi.updateStatus` | `status` | `{ ticket: { id, status } }` | CHUẨN |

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
- Sắp xếp `messages` theo `createdAt` ở frontend vì backend không cam kết thứ tự.
- Không có realtime, tải lại định kỳ khi đang mở chi tiết.
- Khách cũng chưa có trang gửi ticket. API khách đã có: `GET/POST /tickets`, `GET /tickets/:id`, `GET/POST /tickets/:id/messages`.

### 4.4 Nhật ký hoạt động (spec 005 US3)

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 11 | GET | `/admin/activity-logs` | `adminIdentityApi.activityLogs` | Query: `page?`, `pageSize?`, `action?`, `accountId?`, `ip?`, `from?`, `to?` | `Paged<ActivityLog>` | CHUẨN |

Quy tắc:
- Khác Audit logs: đây là hành động của người dùng, Audit logs là thao tác của admin.
- Backend mới ghi `LOGIN_SUCCESS`, `LOGIN_FAILED`, `LOGOUT`. Các giá trị khác lọc được nhưng chưa có dữ liệu.
- `ip` phải khớp chính xác. `accountId` có thể `null`.

### 4.5 Kết nối tool ngoài (spec 003 US1)

| # | Method | API | Hàm frontend | Gửi lên | Nhận về (`data`) | Dạng |
|---|---|---|---|---|---|---|
| 12 | GET | `/admin/integration-endpoints` | `adminIntegrationApi.list` | Query: `page?`, `pageSize?`, `active?` (xem B5) | `Paged<IntegrationEndpoint>` | CHUẨN |
| 13 | POST | `/admin/integration-endpoints` | `adminIntegrationApi.create` | `code`, `name`, `baseUrl`, `authType`, `timeoutMs` (≥1), `priority` (≥0), `active`, `submitPath?`, `callbackPath?`, `credentials?`, `metadata?` | `{ integrationEndpoint: { id } }` | CHUẨN |
| 14 | GET | `/admin/integration-endpoints/:id` | `adminIntegrationApi.detail` | Không | `{ integrationEndpoint: IntegrationEndpoint }` | CHUẨN |
| 15 | PATCH | `/admin/integration-endpoints/:id` | `adminIntegrationApi.update` | Như tạo, đều `?`, **không có** `code` và `credentials` | `{ integrationEndpoint: { id } }` | CHUẨN |
| 16 | DELETE | `/admin/integration-endpoints/:id` | `adminIntegrationApi.remove` | Không | `{ deleted: true }` | CHUẨN |
| 17 | POST | `/admin/integration-endpoints/:id/rotate-credentials` | `adminIntegrationApi.rotateCredentials` | `credentials` (object) | `{ integrationEndpoint: { id, secretKeyVersion } }` | CHUẨN |
| 18 | POST | `/admin/integration-endpoints/:id/test` | `adminIntegrationApi.test` | `samplePayload?` (object) | `{ testResult: IntegrationTestResult }` | CHUẨN |

`credentials` theo `authType`:

| `authType` | Ô cần nhập |
|---|---|
| `NONE` | Không |
| `API_KEY` | `apiKey`, `headerName?` (mặc định `X-Api-Key`) |
| `BEARER_TOKEN` | `token` |
| `HMAC` | `secret` |

Quy tắc:
- Backend không trả lại mật khẩu/key. Chỉ hiện "Đã cấu hình" theo `credentialsConfigured`; không lưu key ở trình duyệt.
- Test thất bại vẫn trả thành công, phải đọc `testResult.ok`.
- Nút Test gọi thật tới tool ngoài (`POST`), cần cảnh báo trước khi bấm. `httpClient` tự hủy sau 10 giây, nên tăng thời gian chờ nếu `timeoutMs` lớn hơn.

### 4.6 Phạm vi và thống kê voucher

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 19 | GET | `/coupons/:voucherId/stats` | `adminCouponApi.stats` | Không | `{ totalUsage, uniqueUsers, totalDiscount, averageDiscount }` | THÔ |
| 20 | GET | `/coupons/usage` | `adminCouponApi.usage` | Query: `voucherId?` hoặc `accountId?` | `CouponUsage[]` | THÔ |
| 21 | POST | `/coupons/usage` | Không cần làm giao diện | `voucherId`, `accountId`, `orderId`, `discountAmount` | `CouponUsage` | THÔ |
| 22 | GET | `/coupons/:voucherId/products` | `adminCouponApi.products` | Không | `{ id, voucherId, productId, product }[]` | THÔ |
| 23 | PATCH | `/coupons/:voucherId/products` | `adminCouponApi.setProducts` | `productIds: string[]` | Không có body | RỖNG |
| 24 | GET | `/coupons/:voucherId/seasons` | `adminCouponApi.seasons` | Không | `{ id, voucherId, seasonId, season }[]` | THÔ |
| 25 | PATCH | `/coupons/:voucherId/seasons` | `adminCouponApi.setSeasons` | `seasonIds: string[]` | Không có body | RỖNG |
| 26 | GET | `/coupons/:voucherId/packages` | `adminCouponApi.packages` | Không | `{ id, voucherId, packageId, package }[]` | THÔ |
| 27 | PATCH | `/coupons/:voucherId/packages` | `adminCouponApi.setPackages` | `packageIds: string[]` | Không có body | RỖNG |

Quy tắc:
- `voucherId` là `id` của voucher ở `/admin/vouchers`.
- PATCH **thay toàn bộ** danh sách cũ; gửi `[]` là bỏ giới hạn.
- API 20: không có `voucherId` và `accountId` thì trả mảng rỗng. Có cả hai thì chỉ lọc theo `accountId`.
- API 21 tăng số lượt đã dùng của voucher, không đặt nút cho admin bấm tay.

### 4.7 Mùa / sự kiện

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 28 | POST | `/seasons` | `adminSeasonApi.create` | `name`, `slug`, `startDate`, `endDate`, `description?`, `bannerUrl?`, `status?`, `metadata?` | `Season` | THÔ |
| 29 | PATCH | `/seasons/:id` | `adminSeasonApi.update` | Như tạo, đều `?`, **không có** `slug` | `Season` | THÔ |
| 30 | POST | `/seasons/:id/activate` | `adminSeasonApi.activate` | Không | `Season` | THÔ |
| 31 | POST | `/seasons/:id/pause` | `adminSeasonApi.pause` | Không | `Season` | THÔ |
| 32 | POST | `/seasons/:id/end` | `adminSeasonApi.end` | Không | `Season` | THÔ |
| 33 | POST | `/seasons/:id/archive` | `adminSeasonApi.archive` | Không | `Season` | THÔ |
| 34 | DELETE | `/seasons/:id` | `adminSeasonApi.remove` | Không | Không có body | RỖNG |

Quy tắc:
- Danh sách và chi tiết dùng API đã có, dạng CHUẨN, không phân trang: `GET /seasons`, `GET /seasons/:id`.
- `startDate` phải trước `endDate`, `slug` không trùng (`400`).
- Kích hoạt trước ngày bắt đầu thì thành `UPCOMING`, trong thời gian thì `ACTIVE`, đã qua ngày kết thúc thì `400`.

### 4.8 Gói sản phẩm

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 35 | POST | `/packages` | `adminPackageApi.create` | `name`, `slug`, `quantity` (≥1), `displayPrice`, `unitPrice`, `applicableRoles` (`["USER"]`), `products: { productId, quantity }[]`, `seasonId?`, `description?`, `sortOrder?`, `startDate?`, `endDate?`, `metadata?` | `Package` | THÔ |
| 36 | PATCH | `/packages/:id` | `adminPackageApi.update` | Như tạo, đều `?`, thêm `isActive?`, **không có** `slug`, `seasonId`, `products` | `Package` | THÔ |
| 37 | PATCH | `/packages/:id/products` | `adminPackageApi.setProducts` | Body là **mảng trực tiếp**: `[{ productId, quantity }]` | `Package` | THÔ |
| 38 | POST | `/packages/:id/activate` | `adminPackageApi.activate` | Không | `Package` | THÔ |
| 39 | POST | `/packages/:id/deactivate` | `adminPackageApi.deactivate` | Không | `Package` | THÔ |
| 40 | DELETE | `/packages/:id` | `adminPackageApi.remove` | Không | Không có body | RỖNG |

Quy tắc:
- Danh sách và chi tiết dùng API đã có, dạng CHUẨN, không phân trang: `GET /packages`, `GET /packages/:id`.
- Giá phải lớn hơn 0; cần ít nhất một sản phẩm và một role. `slug` không trùng.
- API 37 thay toàn bộ sản phẩm cũ. Chưa có B7 thì không hiện được sản phẩm đang có trong gói.

### 4.9 Nhập hàng và giá vốn

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 41 | POST | `/purchase/batches` | `adminPurchaseApi.createBatch` | `productId`, `batchNumber`, `quantity` (≥1), `costPerUnit`, `purchaseDate`, `seasonId?`, `supplier?`, `notes?` | `PurchaseBatch` | THÔ |
| 42 | GET | `/purchase/batches` | `adminPurchaseApi.batches` | Query: `productId?` hoặc `seasonId?` | `PurchaseBatch[]` | THÔ |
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

Quy tắc: danh sách không phân trang. `totalCost` do backend tính, không gửi lên.

### 4.10 Lợi nhuận

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 53 | POST | `/analytics/profit-records` | `adminAnalyticsApi.createProfitRecord` | `orderId`, `productId`, `quantity` (≥1), `revenue`, `cost`, `seasonId?` | `ProfitRecord` | THÔ |
| 54 | GET | `/analytics/profit-records` | `adminAnalyticsApi.profitRecords` | Query: `productId?` hoặc `seasonId?` | `ProfitRecord[]` | THÔ |
| 55 | GET | `/analytics/profit-summary` | `adminAnalyticsApi.profitSummary` | Query: `startDate?`, `endDate?` | `{ totalRevenue, totalCost, totalProfit, averageMargin, recordCount }` | THÔ |

Quy tắc: `profit` và `profitMargin` do backend tính. Backend còn nhận `sellerId` nhưng role seller đã ngừng, không dùng.

### 4.11 Bán thử sản phẩm

| # | Method | API | Hàm frontend | Gửi lên | Nhận về | Dạng |
|---|---|---|---|---|---|---|
| 56 | POST | `/analytics/test-campaigns` | `adminAnalyticsApi.createTest` | `productId`, `name`, `testBudget`, `testQuantity` (≥1), `costPerUnit`, `startDate`, `seasonId?` | `TestCampaign` | THÔ |
| 57 | GET | `/analytics/test-campaigns` | `adminAnalyticsApi.tests` | Query: `productId?` | `TestCampaign[]` | THÔ |
| 58 | GET | `/analytics/test-campaigns/:id` | `adminAnalyticsApi.test` | Không | `TestCampaign` | THÔ |
| 59 | PATCH | `/analytics/test-campaigns/:id` | `adminAnalyticsApi.updateTest` | `name?`, `testBudget?`, `testQuantity?`, `costPerUnit?`, `soldQuantity?`, `revenue?`, `profit?`, `status?`, `endDate?`, `conclusions?` | `TestCampaign` | THÔ |
| 60 | POST | `/analytics/test-campaigns/:id/sales` | `adminAnalyticsApi.recordTestSale` | `quantity` (≥1), `salePrice` (giá mỗi đơn vị) | `TestCampaign` | THÔ |
| 61 | GET | `/analytics/test-campaigns/:id/evaluation` | `adminAnalyticsApi.evaluateTest` | Không | `{ campaign, performanceMetrics }` | THÔ |
| 62 | POST | `/analytics/test-campaigns/:id/mark-success` | `adminAnalyticsApi.markTestSuccess` | `conclusions?` | `TestCampaign` | THÔ |
| 63 | POST | `/analytics/test-campaigns/:id/mark-failed` | `adminAnalyticsApi.markTestFailed` | `conclusions?` | `TestCampaign` | THÔ |
| 64 | POST | `/analytics/test-campaigns/:id/mark-scale` | `adminAnalyticsApi.markTestScale` | `conclusions?` | `TestCampaign` | THÔ |
| 65 | DELETE | `/analytics/test-campaigns/:id` | `adminAnalyticsApi.removeTest` | Không | Không có body | RỖNG |

Quy tắc:
- Chỉ ghi doanh số khi trạng thái là `TESTING`, nếu không trả `400`.
- `performanceMetrics`: `{ soldPercentage, profitMargin, roi, breakEven, recommendation }`. `recommendation` là `SCALE`, `CONTINUE` hoặc `FAILED`.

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

export interface AdminTicket {
  id: string;
  accountId: string;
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

export type SeasonStatus =
  | 'DRAFT' | 'UPCOMING' | 'ACTIVE' | 'PAUSED' | 'ENDED' | 'ARCHIVED';

export interface Season {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bannerUrl: string | null;
  startDate: string;
  endDate: string;
  status: SeasonStatus;
}

export interface Package {
  id: string;
  seasonId: string | null;
  name: string;
  slug: string;
  description: string | null;
  quantity: number;
  displayPrice: Money;
  unitPrice: Money;
  isActive: boolean;
  startDate: string | null;
  endDate: string | null;
}

export interface PurchaseBatch {
  id: string;
  productId: string;
  seasonId: string | null;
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
  seasonId: string | null;
  quantity: number;
  revenue: Money;
  cost: Money;
  profit: Money;
  profitMargin: string;
  recordedAt: string;
}

export interface TestCampaign {
  id: string;
  productId: string;
  seasonId: string | null;
  name: string;
  testBudget: Money;
  testQuantity: number;
  costPerUnit: Money;
  soldQuantity: number;
  revenue: Money;
  profit: Money;
  status: 'TESTING' | 'SUCCESS' | 'FAILED' | 'CONTINUE' | 'SCALE';
  startDate: string;
  endDate: string | null;
  conclusions: string | null;
}
```

## 6. Bổ sung cho page đã có

Các API này frontend đã gọi, chỉ thiếu trường.

| Page | API đang dùng | Cần thêm |
|---|---|---|
| Chung sức, yêu cầu | `PATCH /campaigns/requests/:requestId/status` | `completedQuantity?`, `failedQuantity?` |
| Chung sức, campaign | `POST /campaigns`, `PATCH /campaigns/:id` | `completionConditions?` (object) |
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
