# Giao việc cho Gemini: header, gộp Liên hệ với Hỗ trợ, trang Buff của khách

Ngày: 15/12/2026. Dự án: `MMO_Shopping_FE`. Mọi đường dẫn file tính từ thư mục này.
Quy tắc chung giữ nguyên như mục 1 của `docs/gemini-frontend-tasks.md`.

## 0. Lệnh giao cho Gemini

```text
Bạn là lập trình viên frontend của dự án MMO_Shopping_FE.
Đọc docs/gemini-header-buff-tasks.md, mục 1 của docs/gemini-frontend-tasks.md,
docs/rules/design.md, docs/rules/reuse.md và docs/rules/structure.md trước khi sửa code.
Làm lần lượt H1, H2, B1, B2. Làm xong mỗi việc thì chạy npm run build và npm run lint,
sửa hết lỗi, báo lại file đã sửa và kết quả, rồi dừng chờ tôi duyệt mới làm việc tiếp theo.
Không sửa backend. Nếu API thật khác tài liệu, dừng lại và báo tôi.
```

## 1. Danh sách việc

| Mã | Việc | File chính |
|---|---|---|
| H1 | Menu "Sàn kênh TikTok" xổ xuống, chứa "Đã thích" | `src/components/Header/Header.tsx` |
| H2 | Gộp "Liên hệ" và "Hỗ trợ" thành một trang | `Header.tsx`, `src/pages/ContactPage.tsx`, `src/pages/TicketsPage.tsx`, `src/routes/index.tsx` |
| B1 | Làm lại trang Buff của khách theo cách admin cấu hình gói mới | `src/pages/BuffPage.tsx`, `src/components/BuffOrderForm/`, `src/components/MyBuffRequests/` |
| B2 | Đổi tên code "chung sức" còn sót thành "buff" | xem danh sách ở B2 |

## H1. Menu "Sàn kênh TikTok" xổ xuống

Hiện tại bên phải icon giỏ hàng có hai chữ "Đã thích" và "Hỗ trợ" nằm lẻ loi. Bỏ cả hai ở đó.

Cách làm:

1. Trong `Header.tsx`, xóa hai `Link` "Đã thích" và "Hỗ trợ" ở cụm bên phải (bản desktop và bản mobile).
2. Mục "Sàn kênh TikTok" trên menu desktop thành một menu xổ xuống:
   - Bấm vào chữ "Sàn kênh TikTok" vẫn đi tới `/products` như cũ.
   - Rê chuột vào, hoặc dùng phím Tab đi vào, thì hiện một bảng nhỏ ngay bên dưới, gồm:
     - "Tất cả kênh" dẫn tới `/products`.
     - "Kênh đã thích" dẫn tới `/favorites`. Chỉ hiện khi đã đăng nhập. Có thể kèm số lượng lấy từ `useFavoritesStore` nếu store có sẵn số đó; không gọi thêm API.
   - Dùng `group-hover` và `group-focus-within` của Tailwind, không cài thư viện. Bảng phải có khoảng đệm phía trên để rê chuột từ chữ xuống bảng không bị mất.
   - Nhấn `Esc` hoặc rời chuột thì bảng ẩn. Thêm `aria-haspopup="true"` và `aria-expanded` cho nút.
   - Mục "Sàn kênh TikTok" sáng (trạng thái đang chọn) khi đường dẫn là `/products`, `/products/...` hoặc `/favorites`.
3. Bản mobile: dưới dòng "Sàn kênh TikTok" hiện thêm dòng con "Kênh đã thích" (thụt vào, chữ nhỏ hơn), chỉ khi đã đăng nhập.
4. Giao diện bảng xổ xuống dùng cùng màu nền và viền với header (`bg-[#070c1b]/95`, `border-sky-300/15`, bo góc `rounded-xl`).

Xong khi: bên phải header chỉ còn giỏ hàng, tên tài khoản, nút Admin (nếu là admin) và Đăng xuất.

## H2. Gộp "Liên hệ" và "Hỗ trợ"

Hiện có hai chỗ làm cùng một việc: trang `/contact` có form gửi yêu cầu hỗ trợ, trang `/tickets` cũng có form tạo yêu cầu và danh sách yêu cầu. Gộp về một trang `/contact`.

Cách làm:

1. Menu chính: đổi chữ "Liên hệ" thành "Hỗ trợ", vẫn dẫn tới `/contact`.
2. Tách phần danh sách yêu cầu trong `TicketsPage.tsx` (lọc trạng thái, danh sách, phân trang, trạng thái tải, trống, lỗi) thành component mới `src/components/MyTickets/MyTickets.tsx`. Bỏ form tạo yêu cầu trong đó, vì `ContactPage` đã có form.
3. `ContactPage.tsx`:
   - Giữ phần thông tin liên hệ và form "Gửi yêu cầu hỗ trợ".
   - Khi đã đăng nhập, thêm mục "Yêu cầu hỗ trợ của tôi" bên dưới, dùng `MyTickets`. Gắn `id="my-tickets"` cho mục này.
   - Khi chưa đăng nhập, mục đó hiện một dòng "Đăng nhập để xem các yêu cầu bạn đã gửi" kèm nút đăng nhập (dùng `loginPathFor`, giống form hiện tại).
   - Gửi form thành công vẫn chuyển tới trang chi tiết yêu cầu như bây giờ. Nếu API không trả `id`, chuyển tới `/contact#my-tickets` thay vì `/tickets`.
4. `src/routes/index.tsx`: đường dẫn `/tickets` chuyển hướng (`Navigate replace`) tới `/contact#my-tickets`. Giữ nguyên `/tickets/:ticketId` (trang chi tiết).
5. Sửa các link đang trỏ tới `ROUTES.TICKETS` để trỏ tới `/contact#my-tickets`:
   - `src/pages/AccountPage.tsx` dòng ~152
   - `src/pages/ContactPage.tsx` dòng ~64 và ~91
   - `src/pages/TicketDetailPage.tsx` dòng ~178 và ~201 (nút quay lại ghi "Quay lại Hỗ trợ")
6. Xóa `src/pages/TicketsPage.tsx` và chỗ khai báo nó trong `src/routes/lazyComponents.ts` sau khi đã chuyển xong.
7. Khi trang mở với `#my-tickets`, cuộn tới mục đó sau khi danh sách tải xong.

API dùng lại, không đổi: `ticketApi.list`, `ticketApi.create`, `ticketApi.detail` trong `src/common/apis/ticketApi.ts`.

Xong khi: menu chỉ còn một mục "Hỗ trợ"; mở `/tickets` cũ thì về `/contact` và thấy danh sách yêu cầu.

## B1. Làm lại trang Buff của khách

### Bối cảnh

Admin giờ tạo gói buff bằng cách chọn dịch vụ của nhà cung cấp, đặt tên, rồi bấm "Bật bán". Giá bán do hệ thống tự tính: giá nhập của nhà cung cấp × tỷ giá × (1 + % hoa hồng admin đặt), và tự cập nhật mỗi giờ. Trang `/buff` của khách phải khớp cách này: khách chọn nền tảng, chọn gói, dán link, nhập số lượng, thấy giá, gửi.

Trang hiện ra "Chưa có gói đang mở" khi chưa có gói nào **đang chạy**. Đó là đúng, không phải lỗi. Muốn thấy gói thì admin vào `/admin/buff`, thêm gói và bấm "Bật bán".

### API

Tất cả đã có trong `src/common/apis/chungSucApi.ts` (sẽ đổi tên ở B2):

| Việc | Hàm | API | Cần đăng nhập |
|---|---|---|---|
| Lấy gói đang bán | `activeCampaigns()` | `GET /campaigns/active` | Không |
| (Không dùng trên `/buff`) Tính giá | `calculatePrice(...)` | `POST /pricing/calculate` | Có |
| Gửi yêu cầu | `createRequest(campaignId, body)` | `POST /buff-tuong-tac/campaigns/:id/requests` | Có |
| Yêu cầu của tôi | `myRequests()` | `GET /campaigns/requests/me` | Có |
| Hủy yêu cầu | `cancelRequest(id)` | `POST /campaigns/requests/:id/cancel` | Có |

Một gói (`CampaignDto`) có: `id`, `name`, `description`, `buffType`, `platform`, `inputType` (`QUANTITY` hoặc `COMMENTS`), `minQuantity`, `maxQuantity`, `productId`, `seasonId`, và `pricePerThousand` (giá bán VND cho 1.000 lượt, dạng chuỗi như `"1052"`, có thể `null` nếu gói chưa có giá).

Body gửi yêu cầu, chỉ đúng các trường này:

- Gói thường: `{ "targetAccount": "https://...", "requestedQuantity": 1000 }`
- Gói bình luận (`inputType = COMMENTS`): `{ "targetAccount": "https://...", "comments": ["...", "..."] }`

**Giá hiển thị lấy từ `pricePerThousand`, ai cũng xem được, không cần đăng nhập.** Tổng tạm tính = `pricePerThousand × số lượng / 1000`, làm tròn lên đồng. Đây chỉ là số hiển thị; số tiền thật do backend tính lúc đặt đơn. Không gọi `calculatePrice` trên trang `/buff` nữa (API đó cần đăng nhập). Gói có `pricePerThousand = null` thì không cho chọn và ghi "Chưa có giá".

**Đăng nhập chỉ khi gửi.** Khách chưa đăng nhập vẫn chọn gói, nhập link, số lượng, thấy tổng tiền. Bấm "Đăng nhập để đặt" thì lưu gói, link, số lượng vào `sessionStorage` (khóa `mmo_buff_draft`), chuyển sang trang đăng nhập với `returnTo=/buff`. Đăng nhập xong quay lại `/buff` thì điền lại đúng gói, link, số lượng từ `sessionStorage` rồi xóa khóa đó. Khách bấm "Gửi yêu cầu" một lần nữa mới gửi; không tự gửi.

### Bố cục

Giữ nền sao và hai cột như bây giờ (`BuffPage.css`, `buff-panel`, `buff-control`). Cột trái là luồng đặt, cột phải là "Yêu cầu của tôi" và "Lưu ý".

Cột trái, theo thứ tự, đánh số bước cho khách dễ theo:

1. **Chọn nền tảng.** Nút cho từng nền tảng có gói, kèm số gói, ví dụ "TikTok · 3 gói". Dùng `platformLabel`.
2. **Chọn gói.** Thẻ cho từng gói của nền tảng đó: tên gói, loại tương tác (`BUFF_TYPE_LABELS`), khoảng số lượng "Từ 100 đến 10.000", mô tả nếu có. Thẻ đang chọn có viền sáng. Mỗi thẻ hiện giá "1.052 ₫ / 1.000 lượt" từ `pricePerThousand`.
3. **Nhập thông tin.** Dùng lại `BuffOrderForm`:
   - Ô "Link bài viết hoặc kênh", gợi ý theo nền tảng: TikTok `https://www.tiktok.com/@ten/video/...`, Facebook `https://www.facebook.com/...`, các nền tảng khác `https://...`.
   - Ô "Số lượng", có sẵn các nút chọn nhanh trong khoảng cho phép (ví dụ 1.000, 5.000, 10.000; ẩn nút nằm ngoài khoảng).
   - Gói bình luận: giữ ô nhiều dòng như hiện tại.
4. **Tóm tắt và gửi.** Khung tóm tắt: gói, link (rút gọn), số lượng, giá 1.000 lượt, **tổng tiền tạm tính** in đậm. Nút "Gửi yêu cầu". Chưa đăng nhập thì nút là "Đăng nhập để đặt" như hiện tại.

Sau khi gửi thành công: hiện thông báo trong khung tóm tắt, xóa link, giữ gói đang chọn, và danh sách "Yêu cầu của tôi" tải lại (đã có `onCreated`).

**Không đổi** câu "Yêu cầu đang chờ xử lý và chưa trừ ví." Hiện backend chưa trừ ví khi đặt buff, nên câu này đang đúng. Khi backend làm xong phần trừ ví sẽ có tài liệu khác.

### "Yêu cầu của tôi" (`MyBuffRequests`)

Mỗi dòng hiện:

- Tên gói, link đã che (`targetMasked`), thời gian gửi.
- Thanh tiến độ `completedQuantity / requestedQuantity`, kèm chữ "1.200 / 5.000".
- Trạng thái bằng `StatusBadge` với nhãn tiếng Việt có sẵn (`REQUEST_STATUS_LABELS`).
- Nút "Hủy" chỉ khi trạng thái là `PENDING` (đã có). Bấm hủy phải hỏi lại bằng `ConfirmDialog`.

Nếu có nhiều hơn 5 yêu cầu thì chỉ hiện 5 cái mới nhất và nút "Xem thêm" để mở hết. Không cần phân trang qua API.

### Trạng thái trang

- Đang tải: khung xương (skeleton) cho nút nền tảng và thẻ gói, không chỉ một dòng chữ.
- Lỗi: thông báo lỗi và nút "Thử lại" (đã có).
- Không có gói: giữ `EmptyState`, đổi chữ thành "Chưa có gói buff nào đang bán", nút "Liên hệ hỗ trợ" dẫn tới `/contact`.

Xong khi: admin bật một gói thì khách chưa đăng nhập cũng thấy gói, giá và tổng tiền trên `/buff`; bấm đặt thì phải đăng nhập, quay lại vẫn còn gói, link, số lượng; gửi được yêu cầu và thấy nó trong "Yêu cầu của tôi".

## B2. Đổi tên code "chung sức" thành "buff"

Tính năng Chung Sức cũ đã bỏ. Chỉ đổi tên trong frontend, **không** đổi đường dẫn API (backend vẫn dùng `/campaigns`).

| Cũ | Mới |
|---|---|
| `src/common/apis/chungSucApi.ts` | `src/common/apis/buffApi.ts` |
| `chungSucApi`, `adminChungSucApi` | `buffApi`, `adminBuffApi` |
| `src/common/models/chungSuc.ts` | `src/common/models/buff.ts` |
| `src/common/libs/chungSucRequest.ts` | `src/common/libs/buffRequest.ts` |
| `src/pages/admin/AdminChungSucPage.tsx` | `src/pages/admin/AdminBuffPage.tsx` |
| `src/pages/admin/AdminChungSucRequestsModal.tsx` | `src/pages/admin/AdminBuffRequestsModal.tsx` |

Sửa mọi chỗ import, gồm `src/routes/index.tsx`, `src/routes/lazyComponents.ts`, `src/common/libs/labels.ts`, `BuffOrderForm`, `MyBuffRequests`, `BuffPage.tsx`, `AdminBuffPackageModal.tsx`.

Xóa kiểu `SeasonDto` trong `models/chungSuc.ts`, hiện không còn chỗ nào dùng (kiểm tra bằng tìm kiếm trước khi xóa).

Xong khi: tìm `chungSuc`, `ChungSuc`, `chung-suc` trong `src` không còn kết quả, build và lint không lỗi, `/buff` và `/admin/buff` vẫn chạy.

## 2. Kiểm tra cuối

1. `npm run build` và `npm run lint` không lỗi.
2. Header: rê chuột vào "Sàn kênh TikTok" thấy "Kênh đã thích"; bên phải không còn "Đã thích", "Hỗ trợ".
3. Mở `/tickets` thì về `/contact` và thấy danh sách yêu cầu; vào một yêu cầu rồi bấm quay lại thì về `/contact`.
4. Admin bật một gói ở `/admin/buff`; khách chưa đăng nhập mở `/buff` thấy gói và giá; bấm đặt thì sang đăng nhập, quay lại còn nguyên thông tin, gửi được yêu cầu.
5. Thu nhỏ màn hình còn 375px: header, menu mobile và trang Buff không bị tràn ngang.
