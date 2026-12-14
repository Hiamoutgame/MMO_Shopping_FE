import { Link } from 'react-router-dom';
import { Compass } from '@phosphor-icons/react';
import { APP_CONSTANTS } from '../common/const/app';
import { Button } from '../components/Button/Button';
import { PageContainer } from '../components/PageContainer/PageContainer';

export default function NotFoundPage() {
  return (
    <PageContainer className="flex min-h-[420px] flex-col items-center justify-center gap-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-sky-300/20 bg-sky-400/15 text-sky-300">
        <Compass size={28} weight="duotone" />
      </div>
      <h1 className="text-2xl font-extrabold text-[#f1f5ff] sm:text-3xl">Không tìm thấy trang</h1>
      <p className="max-w-md text-sm text-[#b4c2e0]">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <Link to={APP_CONSTANTS.ROUTES.HOME}>
          <Button variant="primary" size="md">Về trang chủ</Button>
        </Link>
        <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
          <Button variant="secondary" size="md">Xem sàn kênh</Button>
        </Link>
      </div>
    </PageContainer>
  );
}
