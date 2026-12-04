import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle,
  Eye,
  Heart,
  Info,
  LinkSimple,
  TrendUp,
  Users,
} from '@phosphor-icons/react';
import { APP_CONSTANTS } from '../common/const/app';
import { Button } from '../components/Button/Button';
import { cn } from '../common/libs/cn';

type PlatformKey = 'tiktok' | 'facebook' | 'youtube';
type ServiceKey = 'like' | 'follow' | 'view';

interface BuffPackage {
  key: ServiceKey;
  label: string;
  unitLabel: string;
  minQty: number;
  maxQty: number;
  note: string;
}

const PLATFORMS: { key: PlatformKey; label: string }[] = [
  { key: 'tiktok', label: 'TikTok' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'youtube', label: 'YouTube' },
];

const SERVICES: BuffPackage[] = [
  {
    key: 'like',
    label: 'Tăng Like / Tim',
    unitLabel: 'lượt thích',
    minQty: 100,
    maxQty: 50000,
    note: 'Áp dụng cho video hoặc bài viết ở chế độ công khai.',
  },
  {
    key: 'follow',
    label: 'Tăng Follow / Sub',
    unitLabel: 'người theo dõi',
    minQty: 100,
    maxQty: 20000,
    note: 'Nhập đường dẫn trang cá nhân hoặc kênh cần tăng.',
  },
  {
    key: 'view',
    label: 'Tăng View / Lượt xem',
    unitLabel: 'lượt xem',
    minQty: 500,
    maxQty: 200000,
    note: 'Tăng tốc độ phân phối hiển thị cho video ngắn và dài.',
  },
];

export default function BuffPage() {
  const [platform, setPlatform] = useState<PlatformKey>('tiktok');
  const [service, setService] = useState<ServiceKey>('like');
  const [targetUrl, setTargetUrl] = useState('');
  const [quantity, setQuantity] = useState<number>(1000);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const activeService = useMemo(
    () => SERVICES.find((item) => item.key === service) ?? SERVICES[0],
    [service]
  );

  const renderServiceIcon = (key: ServiceKey) => {
    if (key === 'like') return <Heart size={18} weight="duotone" />;
    if (key === 'follow') return <Users size={18} weight="duotone" />;
    return <Eye size={18} weight="duotone" />;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = targetUrl.trim();
    if (!trimmed || (!trimmed.startsWith('http://') && !trimmed.startsWith('https://'))) {
      setUrlError('Vui lòng nhập đường dẫn hợp lệ bắt đầu bằng https://');
      setSubmittedNotice(false);
      return;
    }
    setUrlError(null);
    setSubmittedNotice(true);
  };

  return (
    <div className="w-full bg-[#F8FAFC] py-10 text-slate-900">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Buff tương tác đa nền tảng
          </h1>
          <p className="max-w-[65ch] text-sm text-slate-600 sm:text-base">
            Chọn nền tảng, loại tương tác và dán đường dẫn công khai để chuẩn bị đơn tăng trưởng cho kênh của bạn.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left: Form */}
          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7 sm:p-8"
          >
            {/* Platform Selection */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-900">Nền tảng</label>
              <div className="grid grid-cols-3 gap-2.5">
                {PLATFORMS.map((item) => {
                  const isActive = platform === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setPlatform(item.key);
                        setSubmittedNotice(false);
                      }}
                      className={cn(
                        'h-11 rounded-xl border text-sm font-bold transition-colors cursor-pointer',
                        isActive
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Service Type */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-bold text-slate-900">Loại tương tác</label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {SERVICES.map((item) => {
                  const isActive = service === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setService(item.key);
                        setQuantity(Math.max(item.minQty, Math.min(quantity, item.maxQty)));
                        setSubmittedNotice(false);
                      }}
                      className={cn(
                        'flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm font-bold transition-colors cursor-pointer',
                        isActive
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-[#F8FAFC] text-slate-700 hover:bg-slate-100'
                      )}
                    >
                      <span className={isActive ? 'text-emerald-700' : 'text-slate-500'}>
                        {renderServiceIcon(item.key)}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500">{activeService.note}</p>
            </div>

            {/* Target URL Input */}
            <div className="flex flex-col gap-2">
              <label htmlFor="buff-target-url" className="text-sm font-bold text-slate-900">
                Đường dẫn bài viết hoặc kênh
              </label>
              <div className="relative">
                <LinkSimple
                  size={18}
                  weight="regular"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="buff-target-url"
                  type="url"
                  value={targetUrl}
                  onChange={(event) => {
                    setTargetUrl(event.target.value);
                    if (urlError) setUrlError(null);
                    setSubmittedNotice(false);
                  }}
                  placeholder="https://www.tiktok.com/@kenhcuaban/video/..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white"
                />
              </div>
              <p className="text-xs text-slate-500">
                Đảm bảo tài khoản và bài viết đang bật công khai trước khi gửi yêu cầu.
              </p>
              {urlError && <p className="text-xs font-semibold text-rose-600">{urlError}</p>}
            </div>

            {/* Quantity Input */}
            <div className="flex flex-col gap-2">
              <label htmlFor="buff-quantity" className="text-sm font-bold text-slate-900">
                Số lượng cần tăng
              </label>
              <input
                id="buff-quantity"
                type="number"
                min={activeService.minQty}
                max={activeService.maxQty}
                step={100}
                value={quantity}
                onChange={(event) => {
                  const next = Number(event.target.value) || activeService.minQty;
                  setQuantity(next);
                  setSubmittedNotice(false);
                }}
                className="h-11 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 font-mono text-sm font-bold text-slate-900 outline-none transition-colors focus:border-emerald-500 focus:bg-white"
              />
              <p className="text-xs text-slate-500">
                Giới hạn từ {activeService.minQty.toLocaleString('vi-VN')} đến{' '}
                {activeService.maxQty.toLocaleString('vi-VN')} {activeService.unitLabel}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" variant="primary" size="lg">
                Kiểm tra cấu hình đơn
              </Button>
              <Link to={APP_CONSTANTS.ROUTES.CONTACT}>
                <Button type="button" variant="secondary" size="lg">
                  Nhờ chủ shop tư vấn
                </Button>
              </Link>
            </div>

            {submittedNotice && (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-bold">Thông tin đơn đã hợp lệ</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
                    Gói {activeService.label} trên {PLATFORMS.find((p) => p.key === platform)?.label} với số lượng{' '}
                    {quantity.toLocaleString('vi-VN')} {activeService.unitLabel} đã sẵn sàng. Vui lòng liên hệ trực tiếp tại trang Liên hệ hoặc kiểm tra số dư Ví để hoàn tất xác nhận đơn.
                  </p>
                </div>
              </div>
            )}
          </form>

          {/* Right: Order Summary & Notes */}
          <aside className="flex flex-col gap-5 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <TrendUp size={18} weight="duotone" />
                </div>
                <h2 className="text-base font-extrabold text-slate-900">Tóm tắt yêu cầu</h2>
              </div>

              <dl className="divide-y divide-slate-100 text-sm">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-slate-500">Nền tảng</dt>
                  <dd className="font-bold text-slate-900">
                    {PLATFORMS.find((p) => p.key === platform)?.label}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-slate-500">Dịch vụ</dt>
                  <dd className="font-bold text-slate-900">{activeService.label}</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-slate-500">Số lượng</dt>
                  <dd className="font-mono font-bold text-emerald-700">
                    {quantity.toLocaleString('vi-VN')} {activeService.unitLabel}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F1F5F9] p-6">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Info size={18} weight="duotone" className="text-emerald-700" />
                <span>Lưu ý khi chạy Buff</span>
              </div>
              <ul className="space-y-2 text-xs leading-relaxed text-slate-600">
                <li>Không đổi tên người dùng hoặc chuyển sang chế độ riêng tư trong lúc đơn đang chạy.</li>
                <li>Không đặt nhiều đơn cùng lúc cho cùng một đường dẫn để tránh sai lệch bộ đếm.</li>
                <li>Số dư thanh toán được quản lý tập trung qua ví trong tài khoản của bạn.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
