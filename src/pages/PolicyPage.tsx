import { Link } from 'react-router-dom';
import { Button } from '../components/Button/Button';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { APP_CONSTANTS } from '../common/const/app';

export default function PolicyPage() {
  return (
    <PageContainer className="flex flex-col gap-8">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        {/* Opening */}
        <header className="flex flex-col gap-3 border-b border-slate-200 pb-6">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            Chính sách &amp; Bảo hành
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Chính sách giao dịch và sử dụng dịch vụ
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Tại MMO Shopping, mọi giao dịch mua tài khoản TikTok và đặt đơn buff tương tác đều được vận hành trực tiếp bởi chủ shop với tiêu chí:{' '}
            <strong className="font-bold text-slate-900">NHANH CHÓNG - MINH BẠCH - ĐÚNG CAM KẾT.</strong>
          </p>
        </header>

        {/* Section 1 */}
        <section className="flex flex-col gap-2.5 border-b border-slate-200 pb-6">
          <h2 className="text-xl font-bold text-slate-900">
            1. Chính sách bàn giao tài khoản TikTok
          </h2>
          <div className="flex flex-col gap-2 text-sm leading-relaxed text-slate-600">
            <p>
              Mỗi ô tài khoản TikTok đăng bán trên sàn đều đi kèm ảnh chụp thực tế và thông tin mô tả rõ ràng trước khi thanh toán.
            </p>
            <p>
              Sau khi thanh toán thành công, hệ thống hoặc chủ shop sẽ bàn giao đầy đủ thông tin đăng nhập. Người mua kiểm tra lại trạng thái kênh, lượng follower và đổi thông tin bảo mật ngay khi tiếp nhận.
            </p>
          </div>
        </section>

        {/* Section 2 */}
        <section className="flex flex-col gap-2.5 border-b border-slate-200 pb-6">
          <h2 className="text-xl font-bold text-slate-900">
            2. Phạm vi hỗ trợ dịch vụ Buff tương tác
          </h2>
          <div className="flex flex-col gap-2 text-sm leading-relaxed text-slate-600">
            <p>
              <strong className="font-bold text-slate-900">Điều kiện đơn hợp lệ:</strong> Tài khoản hoặc bài viết đích phải ở chế độ công khai trong suốt thời gian đơn đang chạy.
            </p>
            <p>
              <strong className="font-bold text-slate-900">Xử lý sự cố:</strong> Nếu đơn không chạy hoặc thiếu số lượng so với gói đã đặt do lỗi hệ thống, shop sẽ kiểm tra và bù đủ hoặc hoàn lại số dư vào ví tài khoản.
            </p>
          </div>
        </section>

        {/* Section 3 */}
        <section className="flex flex-col gap-2.5 border-b border-slate-200 pb-6">
          <h2 className="text-xl font-bold text-slate-900">
            3. Trường hợp miễn trừ bảo hành
          </h2>
          <div className="flex flex-col gap-2 text-sm leading-relaxed text-slate-600">
            <p>
              Shop không áp dụng bảo hành đối với các sự cố phát sinh từ phía người dùng sau khi đã bàn giao thành công:
            </p>
            <ul className="list-inside list-disc space-y-1.5">
              <li>Đăng nội dung vi phạm tiêu chuẩn cộng đồng của TikTok dẫn đến khóa kênh hoặc hạn chế tính năng.</li>
              <li>Tự ý đổi tên người dùng, ẩn riêng tư bài viết trong khi đơn buff tương tác đang xử lý.</li>
              <li>Đặt trùng nhiều đơn buff cùng lúc cho một đường dẫn tại nhiều hệ thống khác nhau.</li>
              <li>Làm lộ thông tin đăng nhập hoặc để thiết bị cá nhân nhiễm mã độc.</li>
            </ul>
          </div>
        </section>

        {/* Section 4 */}
        <section className="flex flex-col gap-2.5 border-b border-slate-200 pb-6">
          <h2 className="text-xl font-bold text-slate-900">
            4. Quy trình nạp ví và đối soát
          </h2>
          <div className="flex flex-col gap-2 text-sm leading-relaxed text-slate-600">
            <p>
              Số dư tài khoản được nạp qua chuyển khoản ngân hàng quét mã QR với nội dung chuyển khoản định danh theo từng tài khoản.
            </p>
            <p>
              Nếu giao dịch đã trừ tiền nhưng chưa cộng số dư sau 5 phút, vui lòng gửi mã giao dịch kèm ảnh biên lai qua trang Liên hệ để chủ shop kiểm tra và xử lý trực tiếp.
            </p>
          </div>
        </section>

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-sm text-slate-600">
            Cần giải đáp thêm về đơn hàng hoặc bảo hành?
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
              <Button variant="secondary" size="md">
                Xem sàn kênh
              </Button>
            </Link>
            <Link to={APP_CONSTANTS.ROUTES.CONTACT}>
              <Button variant="primary" size="md">
                Liên hệ hỗ trợ
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
