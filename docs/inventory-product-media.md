# Ảnh và mô tả sản phẩm trong kho

Áp dụng cho API có tiền tố `/api/v1`. Theo [spec 001](../../MMO_Shopping_BE/specs/001-identity-catalog/contracts/catalog/GET_products_id.md), ảnh bìa là phần tử đầu của `imageUrls`. Mô tả dùng văn bản thuần. Mọi phân loại của sản phẩm dùng chung nội dung này. Các thao tác nhập kho theo spec 005 tiếp tục dùng `productVariantId`.

## 1. Đề xuất mới cho backend

`POST /admin/product-images` yêu cầu vai trò ADMIN và nhận `multipart/form-data` với một trường `file`. Giới hạn đề xuất là 5 MiB (5.242.880 byte), định dạng JPEG, PNG hoặc WebP. Server kiểm tra nội dung tệp, cấp tên riêng và trả URL HTTPS công khai ổn định. Upload thành công chưa thay ảnh đang bán.

Phản hồi 201

```json
{"success":true,"data":{"url":"https://cdn.example.com/products/travel-01.webp"}}
```

Trả 413 nếu quá dung lượng, 415 nếu sai định dạng, 401/403 nếu thiếu quyền. Ví dụ lỗi 415

```json
{"success":false,"errorCode":"INVALID_IMAGE_TYPE","message":"Chỉ nhận ảnh JPG, PNG hoặc WebP."}
```

## 2. Lưu nội dung sản phẩm

Gửi các trường đã đổi qua `PATCH /admin/products/:id`. Khi tạo mới, gửi cùng các trường của `POST /admin/products`. FE tải từng tệp mới qua một request riêng, giữ URL ảnh cũ và chỉ gửi mảng `imageUrls` sau khi tải thành công toàn bộ. Backend thay thế cả mảng, giữ nguyên thứ tự các URL duy nhất. Đổi bìa đưa ảnh được chọn lên đầu. Gửi `[]` để xóa hết ảnh. Chuỗi mô tả rỗng dùng để xóa mô tả. Trường bị bỏ qua giữ giá trị cũ.

```json
{
  "description": "Kênh video du lịch Việt Nam, nội dung khám phá và ẩm thực địa phương.",
  "imageUrls": ["https://cdn.example.com/products/travel-01.webp", "https://cdn.example.com/products/travel-02.webp"]
}
```

Trả `data.product` đầy đủ theo `AdminProductDto` trong [admin.ts](../src/common/models/admin.ts), gồm cả `variants`, `categories`, `primaryCategory`, `status` và thời gian cập nhật. FE dùng kết quả này để cập nhật bộ chọn sản phẩm.

Khi bấm Lưu ở Tồn kho, FE kiểm tra form, tải ảnh nếu có, cập nhật sản phẩm nếu nội dung đổi, rồi gọi `POST /admin/inventory-items` hoặc `PATCH /admin/inventory-items/:id`. Các request độc lập. Nếu bước kho lỗi, nội dung sản phẩm đã cập nhật vẫn được giữ. Nên dọn tệp chưa gắn sản phẩm sau một khoảng chờ.

## 3. Dữ liệu người mua

`GET /products/:id` trả 200 theo mẫu dưới đây. `GET /products` dùng cùng đối tượng trong `data.items[]` kèm `page`, `pageSize`, `total`, `totalPages`. Không đưa thông tin đăng nhập, giá vốn hoặc metadata nội bộ vào hai phản hồi này.

```json
{
  "success": true,
  "data": {
    "product": {
      "id": "8f8f7a6e-62c7-4c2f-95bc-33d8312e7a7a",
      "slug": "tiktok-du-lich",
      "name": "TikTok · Kênh du lịch",
      "description": "Kênh video du lịch Việt Nam, nội dung khám phá và ẩm thực địa phương.",
      "imageUrls": ["https://cdn.example.com/products/travel-01.webp", "https://cdn.example.com/products/travel-02.webp"],
      "categories": [{"id":"37173133-667e-4a38-a015-52fdb4335b9e","name":"Sản phẩm TikTok","slug":"san-pham-tiktok"}],
      "minPrice": "89000",
      "totalAvailable": 5,
      "variants": [{"id":"3568bcba-72fb-46f4-b8d3-9adca113e27a","name":"1.000+ người theo dõi","price":"89000","availableQuantity":5}]
    }
  }
}
```

## Thử với mock

Chạy FE ở chế độ dev với `VITE_USE_MOCK=true`, đăng nhập `admin@example.com`. Vào Kho hàng → Sản phẩm & phân loại → sửa TikTok · Kênh du lịch. Chọn nhiều ảnh, đặt ảnh thứ hai làm bìa, nhập mô tả, lưu rồi mở cửa hàng trong cùng tab. Kiểm tra thẻ sản phẩm và trang chi tiết. Mock trả trực tiếp phần `data`, dùng URL `blob:` và lưu trong bộ nhớ đến khi tải lại trang.

Chạy `node --test tests/mock-api.test.mjs` để kiểm tra hợp đồng mock.
