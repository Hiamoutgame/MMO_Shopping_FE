# Kế hoạch triển khai Kinh doanh cho admin và người mua

Bản đề xuất ngày 16/12/2026, cập nhật cùng ngày với quyết định D1, D2, D6, D7, D8 và tách K0a/K0b · Đã đối chiếu mã nguồn trong hai thư mục FE và BE. Chưa chạy backend, truy vấn DB, chuyển tiền hoặc gọi nhà cung cấp. Các đường dẫn tương đối giữa hai repo giả định chúng nằm cạnh nhau.

## 1. Kết quả cần chứng minh

Một admin nhập hai tài khoản A và B cùng Kho, cùng giá bán nhưng ảnh, mô tả, số người theo dõi và vốn khác nhau. A được nhập trước. Khách chọn B, thanh toán rồi nhận chính B. A vẫn bán được. Admin truy từ đơn đến đúng dòng kho, giá vốn và lợi nhuận của B. Khách khác không thấy thông tin bàn giao. Làm được ca này trên API và DB thật là mốc đầu tiên trước khi mở rộng sang QR, khuyến mãi và Buff.

Phạm vi chính gồm Kho hàng, Đơn hàng, Lợi nhuận, Mã giảm giá và Buff tương tác. Phía khách gồm trang chủ, danh sách, chi tiết, yêu thích, giỏ, thanh toán, lịch sử, bàn giao, bảo hành và yêu cầu Buff. Chỉ chạm Nhập hàng, Ví, Dashboard và Partner ở phần cùng dùng kho, tiền, giá vốn hoặc báo cáo. Không viết lại toàn hệ thống, không xóa dữ liệu cũ, không khôi phục trang Catalog độc lập.

## 2. Những quyết định cần ghi vào tài liệu nghiệp vụ

| Quyết định | Phương án lập kế hoạch | Hệ quả nếu thay đổi |
|---|---|---|
| D1. Khách mua gì? | **Đã chốt (16/12/2026):** mỗi ô trên lưới là một tài khoản TikTok cụ thể. Khách chọn tài khoản nào thì nhận đúng tài khoản đó. Không bán theo số lượng hay cấp ngẫu nhiên. **Chốt lại 17/12/2026 ([spec 008](../../MMO_Shopping_BE/specs/008-remove-product-variant/spec.md)):** giá bán theo từng tài khoản, thời hạn bảo hành theo Kho, giá vốn theo tài khoản. Bỏ hẳn biến thể (thay câu cũ "theo phân loại"). | Mọi luồng bán (website ví, QR, Partner) phải giữ đúng inventoryItemId khách chọn. Hết hàng thì báo lỗi, không cấp tài khoản khác thay thế. |
| D2. Ảnh và mô tả | **Đã chốt (16/12/2026):** ảnh lưu trên Cloudinary. Sản phẩm giữ nội dung chung. Mỗi tài khoản có bộ ảnh riêng có thứ tự và mô tả riêng. Cho lưu nháp thiếu ảnh, cần ít nhất một ảnh trước khi đăng bán từng tài khoản. | Kiểm tra DB staging đã chạy migration 1796800100000 (bỏ ràng buộc `preview_images >= 1`). Nếu chưa, lưu nháp không ảnh sẽ lỗi. Không tự sao chép ảnh sản phẩm thành ảnh của từng tài khoản. |
| D3. Thanh toán và hoàn | Đợt đầu dùng tài khoản đã đăng nhập, ví rồi QR trực tiếp. Hoàn TikTok theo BIZ-16 là ghi nhận chuyển khoản thủ công, không cộng ví. Xác nhận riêng yêu cầu khách vãng lai, thời điểm bắt đầu bảo hành và quyền xem sau hoàn. | Nếu hỗ trợ khách vãng lai, cần kiểm thử sở hữu giỏ, xác thực email, lấy đơn và bàn giao trước khi mở. |
| D4. Voucher và lợi nhuận | Đề xuất chỉ giảm phần hàng hợp lệ, giữ lượt khi chờ QR và trả khi hủy/hết hạn. Ghi nhận theo ngày thanh toán, giảm doanh thu theo tiền đã hoàn, giữ vốn hàng đã giao không thu hồi được. | [Spec 005](../../MMO_Shopping_BE/specs/005-admin-panel/spec.md) còn mở cách tính hoàn và có mặc định loại cả vốn. Cần chốt hiển thị theo kỳ bán hay kỳ hoàn, giảm giá toàn phần, trả lượt khi hoàn và chi phí đổi bảo hành trước khi duyệt báo cáo. |
| D5. Buff | Dịch vụ riêng, không dùng kho TikTok. Chốt quy tắc giá mỗi lượt/1.000 lượt, làm tròn, phí, giảm giá, thu tiền và hoàn phần không thực hiện. | [Tài liệu Buff](../../MMO_Shopping_BE/docs/business/buff-tuong-tac.md) đề xuất hoàn ví, còn BIZ-16 quy định chuyển khoản. Chỉ áp dụng ngoại lệ Buff khi đã chốt. |
| D6. Dữ liệu thật | **Đã chốt (16/12/2026):** API và DB thật trên staging, dữ liệu đã ẩn thông tin nhạy cảm, ví thử và nhà cung cấp ở chế độ sandbox. Claude chạy test tự động trước. Chủ shop tự test tay kho/config, thanh toán ví và Buff. Xem phân chia ở mục 6. | Chạy giao dịch có tiền hoặc tạo yêu cầu nhà cung cấp thật là đợt riêng, cần phạm vi, hạn mức, người đối soát và xác nhận trước khi chạy. |
| D7. QR thanh toán | **Đã chốt (16/12/2026):** mỗi lần thanh toán QR có một mã định danh riêng (paymentCode, đồng thời là nội dung chuyển khoản). Không lưu ảnh hay URL QR vào DB. Nếu cần trả lại QR trong thời hạn 15 phút thì cache bằng Redis, TTL bằng thời hạn thanh toán. | Hiện `orders` đã có `payment_code` và `expires_at`. URL QR được dựng lại từ cấu hình ngân hàng + paymentCode + số tiền nên không cần lưu. Vẫn phải lưu paymentCode, số tiền, hạn và trạng thái trong DB để khớp webhook và đối soát. Bỏ qrUrl và thông tin ngân hàng khỏi response lưu trong `idempotency_records`. |
| D8. Refactor | **Đã chốt (16/12/2026):** refactor theo từng đợt. Mỗi đợt K1–K5 refactor phần code mà đợt đó chạm tới, bắt đầu bằng luồng mua (giữ hàng theo ID dùng chung cho website, QR, Partner; bán; ghi vốn) trong K2. Không viết lại toàn hệ thống một lần. | Trước khi refactor một luồng, phải có test tự động của luồng đó chạy đạt trên staging (từ K0a) làm mốc so sánh. Phần chưa tới đợt thì giữ nguyên. |

## 3. Sai lệch hiện tại và bằng chứng

| Khu vực | Quan sát từ mã nguồn | Việc cần giải quyết |
|---|---|---|
| Ảnh | [Inventory FE](../src/pages/admin/AdminInventoryPage.tsx) dùng saveItem để PATCH sản phẩm trước khi lưu kho. [Upload FE](../src/common/apis/adminApi.ts) gọi POST /admin/product-images. Chưa tìm thấy handler tương ứng trong BE. [Entity kho](../../MMO_Shopping_BE/src/modules/inventory/entities/inventory-item.entity.ts) đã có previewImages nhưng [response admin](../../MMO_Shopping_BE/src/modules/inventory/utils/inventory-response.ts) thiếu trường đó. | Khi sửa B không thay ảnh của A. Tận dụng cột cũ, thêm đường ghi, đọc và lưu tệp thật. |
| Nhập hàng | [Import service](../../MMO_Shopping_BE/src/modules/inventory/services/inventory-import.service.ts) có preview, mapping, giá vốn và ghi AVAILABLE. [Purchase FE](../src/pages/admin/AdminPurchasePage.tsx) còn cả lô và bậc giá. Spec 005 FR-004 vẫn ghi chưa làm. | Xác minh mức hoàn thiện bằng test. Một luồng nhập, preset dùng chung, một nguồn giá vốn. |
| Lưới, giỏ | [Catalog](../../MMO_Shopping_BE/src/modules/catalog/controllers/catalog.controller.ts) trả sản phẩm. [Shopping FE](../src/common/apis/shoppingApi.ts) gửi variant và số lượng (hiện trạng trước spec 008). [CartItem](../../MMO_Shopping_BE/src/modules/shopping/entities/cart-item.entity.ts) unique theo giỏ và variant. | Hai nick cùng Kho sẽ bị gộp. Phải đổi cả API, dữ liệu giỏ và UI nếu chọn D1. |
| Giao hàng | [Checkout](../../MMO_Shopping_BE/src/modules/commerce/services/commerce.service.ts) gọi [reserveForOrderItem](../../MMO_Shopping_BE/src/modules/inventory/services/inventory.service.ts) lấy hàng khả dụng cũ nhất. [Partner](../../MMO_Shopping_BE/src/modules/partner/services/partner-commerce.service.ts) đã có nhánh mua theo ID. [QR handler](../../MMO_Shopping_BE/src/modules/finance/services/direct-payment-handler.service.ts) dọn giỏ theo variant và số lượng (hiện trạng trước spec 008). | Dùng chung logic khóa đúng hàng. Tách giữ chỗ khỏi bán, không dùng hàm bán ngay cho QR. Dọn đúng dòng giỏ khi thanh toán. |
| Voucher | [CouponsService](../../MMO_Shopping_BE/src/modules/coupons/services/coupons.service.ts) có phạm vi sản phẩm. CommerceService.getVoucherResult tính trên subtotal, chưa thấy đối chiếu phạm vi. checkoutDirect ghi lượt lúc tạo đơn, [timeout worker](../../MMO_Shopping_BE/src/modules/commerce/workers/payment-timeout.worker.ts) nhả kho nhưng chưa thấy trả lượt. | Dùng chung phép tính, hạn mức và lịch sử cho xem trước, ví, QR, thống kê. |
| Báo cáo | [OrderItem](../../MMO_Shopping_BE/src/modules/commerce/entities/order-item.entity.ts) thiếu giá vốn lúc bán. [Profit FE](../src/pages/admin/AdminProfitPage.tsx) có nhập tay và lọc chi tiết khác tổng. [Analytics](../../MMO_Shopping_BE/src/modules/analytics/services/analytics.service.ts) đọc profit_records, [Dashboard](../../MMO_Shopping_BE/src/modules/system/services/system-query.service.ts) dựa trên đơn theo placedAt. | Ghi vốn từ đơn đầu tiên. Đồng bộ ngày, bộ lọc, hoàn tiền, chiết khấu và tổng. Xác minh paidAt, paymentMethod, deliveredAt cho ví. |
| Buff | [joinCampaign](../../MMO_Shopping_BE/src/modules/buff-tuong-tac/services/buff-tuong-tac.service.ts) tính giá, lưu yêu cầu rồi đưa vào hàng đợi. Chưa thấy trừ ví tại đây. [Form FE](../src/components/BuffOrderForm/BuffOrderForm.tsx) tự nhân giá bằng Number. | Kiểm tra toàn bộ đường xử lý tiền trước khi gửi dịch vụ có phí. Backend báo tổng cuối cùng. |

## 4. Hợp đồng đích đề xuất cho D1

Tất cả route dưới đây dùng tiền tố /api/v1. Đối chiếu lại OpenAPI lúc chạy trước khi khóa hợp đồng. Response theo envelope success/data hiện có, danh sách dùng items, total, page, pageSize, totalPages. Tiền là chuỗi thập phân VND. Thời điểm trả ISO có múi giờ.

| Thao tác | Thay đổi dự kiến | Điều phải giữ |
|---|---|---|
| POST /admin/product-images | Một file mỗi request, trả data.url. FE chọn nhiều tệp, chỉ gửi mảng khi tải xong. Kiểm định dạng thật, kích thước, quyền, xoay ảnh và loại metadata ảnh không cần thiết. | Giữ thứ tự, đổi bìa không tải lại. Lỗi giữa chừng cho thử lại. Dọn tệp chưa tham chiếu sau thời gian chờ, không xóa ảnh còn được dùng. |
| POST/PATCH /admin/products | Giữ imageUrls, description chung, trạng thái, thêm warrantyDurationDays. Giá nằm trên tài khoản; API variants bị xóa (spec 008). | Chỉ hai nhóm dịch vụ theo BIZ-UI-01. Không đưa sản phẩm định giá Buff vào lưới TikTok. |
| POST/PATCH/GET /admin/inventory-items | Bổ sung previewImages, publicDescription, trạng thái hiển thị tách khỏi trạng thái kho. Payload chỉ nhận khi ghi. Import dùng chung kiểm tra dữ liệu, tách nhập và đăng. | Đổi ảnh B không cần PATCH product. Chặn sửa làm sai đơn đang giữ hoặc đã bán. Chỉ admin đọc costPrice. |
| GET /listings và /listings/:inventoryItemId (mới) | Trả inventoryItemId, productId, tên, giá, thông tin bảo hành, previewImages, publicDescription và publicMetadata theo danh sách trường được phép. | Chỉ hàng đăng bán, AVAILABLE, giá lớn hơn 0 và Kho ACTIVE. Không lộ dữ liệu riêng, giá vốn, payload hoặc metadata nội bộ. Giữ /products cho khách hàng API cũ. |
| POST /cart/items | Gửi inventoryItemId, server tra Kho và giá. Mỗi tài khoản một dòng, số lượng 1. Xóa bằng cartItemId. | Thêm giỏ không giữ hàng. Gửi trùng không tăng số lượng. Giỏ cũ chưa có ID yêu cầu chọn lại. |
| POST /vouchers/validate, /checkout, /checkout/direct | Dùng cùng nguồn giá và điều kiện bán. Giữ Idempotency-Key cho cùng ý định, đổi khóa khi đổi nội dung. | Trả lỗi rõ khi hết hàng, giá thay đổi, thiếu số dư, mã hết lượt. Không cấp nick thay thế. |
| GET /orders/:id và /admin/orders/:id | Trả liên kết ổn định từ dòng đơn tới tài khoản đã mua. Phân biệt chờ tiền, đã trả, đang giao, hoàn tất, hoàn một phần và hoàn hết. | Chỉ chủ đơn đủ điều kiện nhận bàn giao. Admin và danh sách không chứa mật khẩu. Bảo hành dùng ID thay vì vị trí mảng. |
| Báo cáo hiện có | Dùng chung truy vấn cho chi tiết, tổng và dashboard. Lọc ngày, sản phẩm, phương thức, kênh bán. | Phân trang không đổi tổng. Phân quyền admin. Không cộng lại bản ghi nhập tay. |

Ví dụ kết quả mong đợi của GET /listings/:inventoryItemId, các UUID và tên miền chỉ minh họa.

```json
{
  "success": true,
  "data": {
    "listing": {
      "inventoryItemId": "13b52889-31a9-45a8-92a4-42cde44138b2",
      "productId": "46b8b551-93b9-4a39-9289-b821da68921a",
      "name": "Kênh du lịch B",
      "price": "100000.0000",
      "warrantyDays": 7,
      "previewImages": ["https://cdn.example.com/b1.webp", "https://cdn.example.com/b2.webp"],
      "publicDescription": "Nội dung khám phá miền Tây",
      "publicMetadata": { "followerCount": 12500, "videoCount": 48, "niche": "Du lịch" }
    }
  }
}
```


## 5. Thứ tự triển khai và nghiệm thu

Mỗi đợt gồm hợp đồng API, migration nếu cần, backend, FE, test và cập nhật tài liệu trong cùng phạm vi. Mỗi đợt kết thúc bằng một luồng chạy được. K0 có thể bắt đầu ngay. K1–K4 dưới đây giả định chọn bán từng tài khoản. Chốt D1 trước khi thay đổi ràng buộc dữ liệu.

### K0 · Xác lập dữ liệu và môi trường

K0 tách làm hai bước (chốt 16/12/2026):

- **K0a · Staging tối thiểu.** DB staging mới, chạy toàn bộ migration, nạp seed A–E và tài khoản admin, U1, U2 đúng số liệu mục 6. Cloudinary dùng thư mục riêng cho staging. Thêm cấu hình Playwright riêng cho staging, lấy `BASE_URL` từ biến môi trường và dừng ngay nếu host DB không phải staging. Đủ để chạy test tự động và để chủ shop test T03.
- **K0b · Dữ liệu thật đã ẩn danh.** Các mục dưới đây, làm sau khi K0a chạy ổn.

#### K0a · Cách chạy (đã dựng 16/12/2026)

Staging là Docker local: PostgreSQL `127.0.0.1:5434/mmo_staging`, Redis `127.0.0.1:6380`, API NestJS cổng 4100. Mọi lệnh đi qua `scripts/staging/env.mjs`. Lệnh này nạp `.env.staging` và dừng nếu DB/Redis không phải container staging, hoặc nếu `.env.staging` thiếu một khóa có trong `.env`/`.env.test` (để không rơi về DB thật). Các URL nhà cung cấp (SePay API, Hoàn Phí, Tăng Tương Tác) trỏ tới địa chỉ chặn `127.0.0.1:9`, không có request nào ra ngoài.

| Việc | Lệnh (trong `MMO_Shopping_BE`) |
|---|---|
| Tạo `.env.staging` lần đầu (không ghi đè) | `npm run staging:init` |
| Bật / tắt container | `npm run staging:up` / `npm run staging:down` |
| Xóa sạch dữ liệu staging | `npm run staging:reset` rồi chạy lại các bước dưới |
| Migration, role và admin | `npm run staging:migrate` rồi `npm run staging:seed-admin` |
| Seed A–E, voucher K0A10, U1/U2 có 300.000đ | `npm run staging:seed` (chỉ chạy được một lần sau reset) |
| Chạy API để test tay | `npm run staging:start` |
| Bộ test tự động | `npm run test:staging` |
| FE nối API staging, không mock | `pnpm dev:staging` trong `MMO_Shopping_FE` |

Tài khoản admin nằm trong `.env.staging` (`SEED_ADMIN_*`). Email, mật khẩu U1/U2 và ID của A–E, voucher nằm trong `.env.staging.seed`. Cả hai file không được commit. Cloudinary chưa nối, điền `CLOUDINARY_*` trong `.env.staging` trước K1.

#### K0a · Baseline test tự động (16/12/2026)

Lần đầu chạy `npm run test:staging` trên DB staging mới: 123 đạt, 53 lỗi, 2 không chạy. Sau khi dọn test lỗi thời (cùng ngày): **146 đạt, 18 lỗi** (164 test).

Đã dọn, chỉ sửa test, không sửa code sản phẩm:

- Xóa `tests/security/seasons-session.spec.ts` (module seasons đã gỡ). Kiểm tra token đã đăng xuất hoặc không có sessionId (BUG-006) chuyển sang `tests/security/session-revocation.spec.ts` trên API admin sản phẩm.
- Bỏ fixture `seller` và mọi test dùng role SELLER, packages, seasons, mã seller, `analytics/test-campaigns`. API `/sellers/*` trả 410 đã có test trong `admin-account-session1.spec.ts`.
- `price-engine.spec.ts` viết lại theo hai role: engine luôn tính giá theo tier USER cho mọi tài khoản (`PriceEngineService` gán cứng `roleCode = 'USER'`), `sellerCode`/`seasonId`/`packageId` bị từ chối 400.
- `email-verification.spec.ts` và `payment-status-polling.spec.ts` dùng baseURL thay vì cổng 3000. Test polling được viết lại để tự tạo đơn QR thật, thay cho tài khoản và variant giả. Test OTP xóa bộ đếm giới hạn theo IP (`otp:verify:*`) trước mỗi ca.
- Test nạp ví đồng thời đọc đúng trường `deposit` của response.

18 lỗi còn lại, đều do code hoặc cấu hình:

| Nhóm | Test | Quan sát | Đợt |
|---|---|---|---|
| Envelope QR bọc hai lần | 3 polling | `POST /checkout/direct` trả `data.data.orderId` vì service đã trả `{success, data}` rồi controller bọc thêm. FE chỉ bóc một lớp nên luồng QR trên FE không đọc được `orderId` khi nối API thật | K3, sửa sớm |
| Hoàn tiền | refund:90, 227, 249, 270 | Hoàn vượt số còn lại vẫn được 201. Idempotency-Key của đơn này trả kết quả của đơn khác (BUG-013). Chuyển trạng thái sai bị chặn nhưng trả 409 thay vì 400 như test, cần chốt mã lỗi | K3 |
| Voucher | voucher:248, 453; price-engine:178 | `coupons/validate` và price engine không tính lượt đã dùng (BUG-008). Ca voucher 100% cần xác minh nguyên nhân | K3 |
| Price engine | price-engine:233, 250, 263, 319 | Giảm cố định lớn hơn giá cho giá âm. Sản phẩm không tồn tại trả 500. Checkout không dùng giá của price engine (BUG-007). Thực tế bán TikTok không cần price engine hay tier: checkout tính giá từng tài khoản (trước spec 008: `variant.price × quantity`), mỗi tài khoản bán một lần. Chỉ Buff còn gọi price engine. Tier chỉ được tạo bởi script seed Buff, không có màn hình admin | Đề xuất ở K5: Buff tự tính giá bằng `buff-pricing.ts`, bỏ price engine và bảng tier, xóa các test này. Trước đó kiểm tra `price_tiers` trên DB thật. BUG-007 không cần sửa |
| Nạp ví | checkout:460, 548, 573, 627 | Test nạp 100đ hoặc số lẻ, staging chặn dưới 10.000đ. Phát lại callback trả 404 thay vì 409 | K2, chốt mức nạp tối thiểu |

Log đầy đủ chưa lưu vào repo.

- Ghi nhận phiên bản hai repo, các thay đổi đang làm dở và phiên bản migration thực tế. Đọc schema và thống kê số lượng theo trạng thái trước khi ghi. Kiểm kê cart cũ, đơn thiếu mốc thanh toán, kho không có ảnh hoặc vốn, bản ghi profit nhập tay, voucher và yêu cầu Buff còn mở.
- Dựng môi trường riêng cho app, DB khôi phục từ bản dữ liệu được phép dùng, Redis, queue, worker và kho ảnh. Loại thông tin khách thật, thay dữ liệu bàn giao bằng dấu kiểm thử riêng cho A/B rồi mã hóa bằng khóa staging. Ảnh chụp cần che thông tin đăng nhập. Đổi email nhận, cách ly webhook, mail và nhà cung cấp trước khi bật worker.
- Dùng FE với VITE_USE_MOCK=false, kiểm tra VITE_API_BASE_URL và VITE_API_PROXY_TARGET. Đăng nhập admin và hai user ở ba phiên. Xác nhận request chạm NestJS bằng mã truy vết và dữ liệu tồn tại sau tải lại. Mất kết nối phải báo lỗi. Tách nhãn môi trường, không tự rơi về mock.
- Lấy OpenAPI và response thật đã che dữ liệu. So với model FE và docs, đặc biệt envelope, phân trang, ID, trạng thái, ngày, lỗi, giá và quyền. Chạy baseline build, migration trên DB mới lẫn bản có dữ liệu, test hiện có. Ghi lỗi có trước.
- **Đạt khi** có bảng endpoint thực tế, số liệu ban đầu, ca tái hiện chênh lệch và bản khôi phục đã thử. Không có tác động ra ngoài môi trường thử.

### K1 · Admin nhập kho và khách xem đúng tài khoản

- Giữ hai tab Tồn kho và Sản phẩm (Kho) ở /admin/inventory. /admin/catalog chuyển hướng. Gỡ nhầm lẫn giữa “Ảnh chung của sản phẩm” và “Ảnh tài khoản đang bán”. Chỉ cho đổi nội dung chung ở tab sản phẩm.
- Triển khai upload và CRUD từng tài khoản theo mục 4. Tái dùng preview_images. Nếu thêm trường mô tả, trạng thái đăng và thời điểm đăng thì tạo migration mới, không sửa migration đã áp dụng. Định nghĩa riêng nháp/đăng/ẩn và AVAILABLE/RESERVED/SOLD/VOID.
- Hợp nhất nhập tệp và preset giữa Kho hàng và Nhập hàng. Preview 5 dòng, kiểm tra toàn tệp, mapping công khai/bí mật/giá vốn/bỏ qua, báo đúng dòng lỗi, chống nhập lặp. Ghi lô chưa đủ ảnh ở trạng thái nháp theo D2. Bộ chọn Kho cần tìm kiếm và phân trang, tránh giới hạn ngầm 100 sản phẩm.
- Hiển thị lưới mỗi ô một tài khoản, lọc và phân trang phía server. Chi tiết có gallery, metadata, mô tả và giá thật. Rà trang chủ, tìm kiếm, yêu thích, lượt xem, đường dẫn cũ và cache. Giữ /products/:id làm trang nhóm hoặc điểm chọn tài khoản, thêm liên kết chi tiết riêng. Không diễn giải productId thành inventoryItemId.
- **Đạt khi** sửa ảnh, đổi bìa, ẩn B và mở lại trên phiên khách độc lập không làm A thay đổi. API công khai và Partner không thể bán nháp. Nhập lại một lô cùng khóa không nhân đôi kho.

### K2 · Giỏ, ví, bàn giao và ghi giá vốn từ lần bán đầu tiên

- Thêm liên kết giỏ tới inventoryItemId. Chuyển unique giỏ/variant sang giỏ/item (spec 008: bỏ biến thể, xóa dòng giỏ cũ vì không suy ra được tài khoản, không tự chọn tài khoản cho giỏ cũ). Giữ ID mục đã đặt trên dòng đơn hoặc liên kết bất biến kể cả khi QR hết hạn.
- Dùng chung kiểm tra quyền bán và khóa hàng giữa website, QR, Partner. Đọc lại giá và trạng thái trong transaction, khóa các item theo thứ tự ổn định. Không đủ tiền hoặc một item đã bán thì hủy cả giao dịch. Không giữ khóa DB trong lúc chờ dịch vụ bên ngoài.
- Ví thành công phải có đúng một lần ghi nợ, bán đúng item, ghi đơn, giá, tên, SKU, bảo hành, mốc thanh toán/giao, giá vốn và dọn giỏ. Chụp totalCost, costMissing trên từng dòng ngay khi SOLD theo FR-005, bao gồm bán qua Partner. Giá vốn thiếu khác giá vốn bằng 0. Kiểm tra cùng khóa trả lại cùng đơn, cùng khóa khác nội dung bị từ chối.
- Cập nhật /cart, /orders, /orders/:orderId, /admin/orders và form bảo hành. Khi lỗi mạng, cho tra đơn và thử lại an toàn. Phân biệt loading, lỗi, không có dữ liệu, có dữ liệu. Lỗi giao hàng phải truy vết và xử lý lại được mà không trừ ví thêm. Không ghi payload vào log, cache kết quả chống lặp, ảnh test, báo cáo hoặc audit.
- QR hiện cũng gọi `reserveForOrderItem` theo variant (trước spec 008), nên sẽ cấp tài khoản cũ nhất dù giỏ đã chọn B. Từ K2, **tắt QR cho sản phẩm bán theo tài khoản** cho tới khi K3 xong. Không để khách thanh toán QR rồi nhận sai tài khoản.
- **Đạt khi** qua T01–T03, T05, T10 và T12 bên dưới. T04 (tranh mua) và kiểm tra Idempotency-Key chỉ chạy sau khi chủ shop xác nhận T03 mua thành công. Mốc này thử đơn không voucher. Chưa bật mã giảm hoặc QR của luồng mới cho đến khi K3 đạt.

### K3 · Voucher, QR, đơn hàng và hoàn tiền

- /admin/vouchers quản lý thời gian, giới hạn, mã tự sinh, phạm vi, mức giảm và thống kê. Dùng một phép tính chung cho báo giá và thanh toán. Phân bổ giảm theo dòng đủ điều kiện, quy tắc làm tròn cho tổng dòng bằng tổng đơn. Chặn người dùng tự ghi lượt. Rà dữ liệu CouponUsage và VoucherRedemption để không cộng hai lần.
- Giữ đúng B và lượt voucher trong thời gian QR còn hiệu lực. Callback hợp lệ chốt tiền, chụp vốn, bán đúng item, chỉ xóa dòng giỏ đã mua và giao qua worker. QR trả đơn không tạo giao dịch ví. QR nạp ví là luồng riêng. Không hiển thị tên nhà cung cấp trên giao diện khách.
- Hết hạn hoặc hủy phải nhả đúng hàng và lượt một lần. Callback đến trễ, sai tiền hoặc trạng thái không rõ chuyển đối soát. Thử tranh chấp giữa callback và worker hết hạn. Xử lý cả lỗi đẩy job sau khi DB commit, có cách phát lại an toàn. Trang /orders/:orderId/payment phải khôi phục từ BE sau tải lại.
- Admin lọc và xem lịch sử đơn, thực hiện đúng chuyển trạng thái. Không cho đánh dấu đã trả tiền hoặc đã giao chỉ bằng sửa trạng thái. Ghi hoàn một phần/toàn phần với lý do, mã chuyển khoản, số tiền, người thực hiện, thời điểm và khóa chống lặp gắn đúng orderId. Không hoàn vượt số còn lại. Không đưa nick đã giao về AVAILABLE.
- **Đạt khi** T06–T10 cho ra đúng kết quả trong DB, giao diện và audit. Đối soát thêm các đơn chờ cũ trước khi chuyển luồng.

### K4 · Báo cáo lợi nhuận và đối soát

- Dùng đơn, dòng đơn, giá vốn lúc bán và lịch sử hoàn làm nguồn tính. Chốt totalCost theo spec 005 thay cho cách gọi unitCost trong BIZ-34. Nếu cần breakdown, giữ vốn từng đơn vị bán. Không suy lịch sử từ giá vốn hiện tại. Bản ghi cũ thiếu bằng chứng gắn cờ chưa đủ dữ liệu.
- Thống nhất kỳ báo cáo giữa /admin/profit, dashboard và chi tiết đơn. Đề xuất Asia/Ho_Chi_Minh, tuần bắt đầu thứ Hai, khoảng thời gian gồm đầu và loại cuối. Chọn rõ cách xử lý đơn đặt trước nửa đêm nhưng trả sau. Phân bổ hoàn từng dòng có tổng khớp và không trừ voucher lần hai.
- Theo D4, doanh thu thuần = tổng tiền đã thanh toán sau giảm − tiền đã hoàn. Lợi nhuận gộp = doanh thu thuần − giá vốn đã ghi nhận. Biên gộp = tổng lợi nhuận / tổng doanh thu thuần, để trống khi mẫu số bằng 0. Tách theo kênh và kỳ. Hiển thị số đơn thiếu giá vốn. Dùng số thập phân chính xác.
- Đối chiếu song song với báo cáo cũ theo ID đơn, giải thích mọi chênh lệch. Chuyển nhập lợi nhuận thủ công, lô và bậc giá cũ sang chế độ tra cứu sau khi xác minh nơi còn sử dụng. Giữ thao tác điều chỉnh có lịch sử nếu nghiệp vụ cần.
- **Đạt khi** T11 khớp từng dòng, tổng bộ lọc, dashboard và truy vấn kiểm tra độc lập. Sửa giá bán hoặc vốn hiện tại không làm thay đổi đơn cũ.

### K5 · Buff tương tác

Có thể khảo sát và thử hợp đồng sau K0. Chỉ bật thu tiền khi D5 và các kiểm tra tài chính đã đạt.

- Admin quản lý chiến dịch, dịch vụ nhà cung cấp, giới hạn, hệ số, lịch, tạm dừng và hàng chờ. Khách xem đúng dịch vụ khả dụng, nhập link hoặc bình luận, nhận báo giá cuối cùng từ BE và xem lịch sử. Không lẫn vào tồn kho hoặc giỏ TikTok.
- Lưu đơn giá, đơn vị, số lượng, tổng phải trả, vốn nhà cung cấp, tỷ giá nếu có và phiên bản giá. Thay đổi giá trước xác nhận cần báo lại. Kiểm tra ví, ghi yêu cầu và bút toán theo D5 trong transaction. Sau commit mới gửi job. Nếu chưa rõ nhà cung cấp đã nhận, đối soát trước khi gửi lại.
- Xử lý thành công, một phần, hủy và thất bại. Ghi số hoàn, lý do, chi phí thực tế và lịch sử. Tách báo cáo Buff cho đến khi xác định được nguồn vốn. Đơn chưa đối soát không được hiển thị như lợi nhuận chắc chắn.
- **Đạt khi** T13 chạy được với môi trường thử của nhà cung cấp hoặc bộ mô phỏng giao tiếp độc lập. Ghi rõ phần nào chưa xác minh với nhà cung cấp thật.


## 6. Kịch bản test dữ liệu thật

Chọn hai dòng thật đã ẩn danh từ cùng Kho và ghi trước kết quả mong đợi. Dùng thêm bộ đối chứng có số cố định dưới đây khi số thực tế khác. Mỗi ca độc lập, dùng ID mới hoặc khôi phục bản dữ liệu thử. Dùng tài khoản admin, U1, U2. Số dư thử ban đầu mỗi người 300.000đ. A nhập trước, vốn 60.000đ. B nhập sau, vốn 80.000đ. C thiếu vốn, D vốn 0đ. Cả bốn có giá bán 100.000đ. E là sản phẩm ngoài phạm vi mã, giá 50.000đ. Mã thử giảm 10% cho sản phẩm của B, còn một lượt.

| ID | Thao tác | Kết quả cần so trên FE, API và DB |
|---|---|---|
| T01 | Admin thêm A và B, tải nhiều ảnh, đổi bìa B, một tệp lỗi, thử lại rồi ẩn và đăng lại | Không lẫn ảnh, không mất thứ tự hay nhân bản. U1 thấy đúng nội dung sau tải lại. Không lộ dữ liệu riêng trong URL, ảnh hay JSON. |
| T02 | Nhập .txt và .xlsx, sai cột, sai vốn, mapping nhạy cảm, gửi lặp | Preview che bí mật, lỗi không ghi dở lô. Hai lần cùng khóa chỉ ghi một lô. Không nhập Buff. |
| T03 | Thêm A và B cùng Kho, thêm B lần hai, xóa A, mua B bằng ví | Một dòng B, ví U1 còn 200.000đ, A còn bán, B SOLD gắn đúng dòng, vốn 80.000đ, lãi 20.000đ, một lần bàn giao. |
| T04 | Hai người mua B đồng thời, thử lại với website và Partner | Đúng một bên thành công. Bên kia nhận lỗi hết hàng, không trừ tiền, không mất lượt, không tự giao A. |
| T05 | Thiếu tiền, đổi giá, ngừng bán sau khi thêm giỏ, mất mạng sau commit | Không ghi dở đơn. Gửi lại cùng khóa sau commit trả cùng đơn và một bút toán. Giá mới cần xác nhận. |
| T06 | Giỏ B + E, mã 10% chỉ cho B. Hai khách tranh lượt cuối | Tổng 150.000đ, giảm 10.000đ, trả 140.000đ. Báo giá và đơn khớp. Chỉ một lượt được dùng, thống kê khớp. |
| T07 | QR giữ B, thêm A vào giỏ trong lúc chờ, thanh toán đúng và lặp callback/job | B SOLD, A vẫn trong giỏ, ví không đổi. Một lần chụp vốn và giao. Tải lại trang vẫn thấy trạng thái đúng. |
| T08 | QR hết hạn, hủy, callback trễ, sai số tiền hoặc đến cùng lúc với timeout | Chỉ một kết quả cuối. Không bán hai lần, không giữ hàng/lượt vô hạn. Trường hợp bất thường có hồ sơ đối soát. |
| T09 | Mua B 100.000đ, ghi hoàn 30.000đ, lặp thao tác, hoàn nốt 70.000đ | Hoàn lũy kế 30.000đ rồi 100.000đ, ví không tăng. Theo D4 giữ vốn, lãi lần lượt −10.000đ và −80.000đ. Không bán lại B. |
| T10 | Xem đơn bằng chủ đơn, user khác, admin. Test bảo hành còn hạn, quá hạn và thay thế | Chỉ chủ đơn đủ điều kiện thấy dữ liệu giao. Yêu cầu gắn đúng ID. Thay thế trừ đúng kho, không sửa mất liên kết hàng cũ. |
| T11 | Mua A+B, sửa vốn sau bán, thử C và D riêng, lọc kỳ qua nửa đêm | A+B thu 200.000đ, vốn 140.000đ, lãi 60.000đ. C có cờ thiếu vốn, D không có. Chi tiết, tổng và dashboard khớp. |
| T12 | User gọi nghiệp vụ admin và xem dữ liệu công khai, admin thao tác hàng đã giữ/đã bán | Từ chối sai quyền. Không trả costPrice, payload hoặc bí mật qua danh sách, lỗi, log hay bộ nhớ đệm. Không phá trạng thái kho. |
| T13 | Buff 1.000 lượt, hoàn thành 600, gửi lại trạng thái, nhà cung cấp timeout | Không gửi trùng. Nếu D5 hoàn theo lượt thì 400 lượt được bù đúng một lần theo giá đã chốt. Không thay đổi kho TikTok. |

### Phân chia người test (chốt 16/12/2026)

| Thứ tự | Ai | Phạm vi | Cách làm |
|---|---|---|---|
| 1 | Claude | Toàn bộ test tự động hiện có và theo spec: CRUD sản phẩm, voucher, đơn admin, T06, T10, T11, T12 | Playwright gọi API và DB thật trên staging. Báo cáo tách rõ đạt, lỗi có từ trước và chưa chạy. |
| 2 | Chủ shop | Kho/config (T01, T02), thanh toán ví (T03, T05), QR và hoàn tiền (T07–T09), Buff (T13) | Test tay trên FE với `VITE_USE_MOCK=false`. |
| 3 | Claude, sau khi chủ shop xác nhận T03 | T04 tranh mua và Idempotency-Key (gửi lặp cùng khóa, cùng khóa khác nội dung) | Playwright bắn hai request cùng lúc. Chủ shop xem lại kết quả trên giao diện. |

### Cách tổ chức kiểm thử

1. Test đơn vị cho chuyển trạng thái, tính giá, phân bổ, làm tròn và quyền. Test tích hợp bằng PostgreSQL thật cho khóa, rollback, unique, migration và chống xử lý lặp.
2. Mở rộng [Playwright BE](../../MMO_Shopping_BE/tests) ở shopping/cart, commerce/checkout, commerce/refund, business-rules/voucher, catalog, payment-status-polling và buff-tuong-tac. Bổ sung luồng trình duyệt từ admin sang khách trên desktop và mobile. Bộ test mock FE chỉ kiểm tra hồi quy nhanh.
3. [Cấu hình hiện tại](../../MMO_Shopping_BE/playwright.config.ts) ghi dùng DB Neon chung. Xác nhận đích test trước khi chạy. Chạy tuần tự các file, tạo tranh mua bằng hai request đồng bộ trong một ca. Dùng mã lượt chạy, chỉ dọn dữ liệu do ca đó tạo trên DB test, không xóa lịch sử tài chính dùng chung.
4. Với mỗi ca lưu phiên bản code/schema, mã lượt chạy, ID đã che, số dư trước/sau, chuyển trạng thái, số lần ghi sổ, tổng giảm/hoàn/vốn và kết quả mong đợi/thực tế. Không thu thông tin đăng nhập, khóa, payload hay ảnh bàn giao thật. Báo cáo tách rõ chạy thật, giả lập bên thứ ba và chưa chạy.

## 7. Đồng bộ tài liệu và phát hành

| Khi nào | Tài liệu phải cập nhật |
|---|---|
| K0 | [Quy tắc](../../MMO_Shopping_BE/docs/rule/business.md), [nghiệp vụ TikTok](../../MMO_Shopping_BE/docs/business/commerce-tiktok.md), single-owner-shop, specs 000/004. Ghi quyết định, tình trạng và chỗ thay thế yêu cầu cũ. Sửa BIZ-UI-02 về vị trí quản lý sản phẩm. |
| K1 | Specs 001/002/005, [mapping admin](admin-api-mapping.md), [ảnh sản phẩm](inventory-product-media.md). Tách ảnh dùng chung và ảnh từng tài khoản. Phân biệt yêu cầu lúc nhập với điều kiện đăng bán. |
| K2–K3 | Specs 002/003/007, giỏ và ID tài khoản, ví, QR, giao hàng, bảo hành, voucher, hoàn tiền, Partner. Bổ sung sơ đồ trạng thái, request/response thành công và lỗi, quyền, chống lặp, tác động kho/tiền. |
| K4–K5 | Spec 005 FR-004..007, báo cáo kỳ hoàn và đơn lịch sử, docs Buff và spec tích hợp 006. Ghi mẫu số liệu và bằng chứng test. |

**Triển khai an toàn.** Thêm cột/endpoint tương thích trước, chạy thử chuyển đổi trên bản sao và đối chiếu số dòng, sau đó mới đổi FE. Xử lý rõ giỏ cũ, đơn QR đang chờ, hàng chưa có ảnh và dữ liệu Partner. Bật theo nhóm test rồi mở rộng. Theo dõi số đơn chờ giao, giữ hàng quá hạn, callback cần đối soát, giao dịch trùng, chênh ví và số đơn thiếu vốn.

**Điều kiện dừng.** Có giao sai hàng, lộ dữ liệu, trừ tiền lặp, sai tổng không giải thích được hoặc đích môi trường không đúng thì ngừng tạo giao dịch mới ở luồng liên quan. Giữ tiếp nhận và đối soát giao dịch đang chờ. Tắt tính năng mới, không tự chuyển đơn đã chọn tài khoản sang cấp ngẫu nhiên. Giữ lịch sử và dùng bút toán điều chỉnh có audit nếu cần. Chỉ loại bỏ schema/API cũ sau khi không còn client và đơn đang xử lý phụ thuộc.

**Bàn giao.** Mỗi đợt có danh sách thay đổi, hợp đồng đã kiểm tra, migration và cách quay lui, kết quả Txx, chênh lệch chưa giải quyết và người xác nhận nghiệp vụ. Không đánh dấu hoàn tất chỉ vì FE hiển thị được hoặc mock test đạt.

