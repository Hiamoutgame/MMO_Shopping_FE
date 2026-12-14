import { useState } from 'react';
import type { FormEvent } from 'react';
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
import './BuffPage.css';

type PlatformKey = 'tiktok' | 'facebook' | 'youtube';
type ServiceKey = 'like' | 'follow' | 'view';

interface BuffPackage {
  key: ServiceKey;
  label: string;
  unitLabel: string;
  minQty: number;
  maxQty: number;
  note: string;
  icon: typeof Heart;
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
    icon: Heart,
  },
  {
    key: 'follow',
    label: 'Tăng Follow / Sub',
    unitLabel: 'người theo dõi',
    minQty: 100,
    maxQty: 20000,
    note: 'Nhập đường dẫn trang cá nhân hoặc kênh cần tăng.',
    icon: Users,
  },
  {
    key: 'view',
    label: 'Tăng View / Lượt xem',
    unitLabel: 'lượt xem',
    minQty: 500,
    maxQty: 200000,
    note: 'Tăng tốc độ phân phối hiển thị cho video ngắn và dài.',
    icon: Eye,
  },
];

export default function BuffPage() {
  const [platform, setPlatform] = useState<PlatformKey>('tiktok');
  const [service, setService] = useState<ServiceKey>('like');
  const [targetUrl, setTargetUrl] = useState('');
  const [quantity, setQuantity] = useState<number>(1000);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const activeService = SERVICES.find((item) => item.key === service) ?? SERVICES[0];
  const platformLabel = PLATFORMS.find((item) => item.key === platform)?.label;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = targetUrl.trim();
    if (!trimmed || (!trimmed.startsWith('http://') && !trimmed.startsWith('https://'))) {
      setUrlError('Vui lòng nhập đường dẫn hợp lệ bắt đầu bằng http:// hoặc https://.');
      setSubmittedNotice(false);
      return;
    }
    setUrlError(null);
    setSubmittedNotice(true);
  };

  return (
    <div className="buff-page w-full pb-12 text-[#f1f5ff] sm:pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto max-w-2xl py-12 text-center sm:py-16">
          <h1 className="hero-enter text-4xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-5xl">
            Buff tương tác <span className="galaxy-gradient-text">đa nền tảng</span>
          </h1>
          <p className="hero-enter hero-enter-delay-1 mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#b4c2e0] sm:text-base">
            Chọn nền tảng, loại tương tác và nhập đường dẫn công khai để kiểm tra cấu hình yêu cầu.
          </p>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <form
            onSubmit={handleSubmit}
            className="buff-panel flex min-w-0 flex-col gap-6 p-5 sm:p-8"
          >
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-bold text-[#f1f5ff]">Nền tảng</legend>
              <div className="grid grid-cols-3 gap-2.5">
                {PLATFORMS.map((item) => {
                  const isActive = platform === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setPlatform(item.key);
                        setSubmittedNotice(false);
                      }}
                      className="buff-control min-h-11 cursor-pointer px-2 text-sm font-bold"
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-bold text-[#f1f5ff]">Loại tương tác</legend>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {SERVICES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      aria-pressed={service === item.key}
                      onClick={() => {
                        setService(item.key);
                        setQuantity(Math.max(item.minQty, Math.min(quantity, item.maxQty)));
                        setSubmittedNotice(false);
                      }}
                      className="buff-control flex min-h-11 cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left text-sm font-bold"
                    >
                      <Icon aria-hidden="true" size={18} weight="duotone" className="shrink-0 text-sky-300" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-[#9fb0d4]">{activeService.note}</p>
            </fieldset>

            <div className="flex flex-col gap-2">
              <label htmlFor="buff-target-url" className="text-sm font-bold text-[#f1f5ff]">
                Đường dẫn bài viết hoặc kênh
              </label>
              <div className="relative">
                <LinkSimple
                  size={18}
                  weight="regular"
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sky-300"
                />
                <input
                  id="buff-target-url"
                  type="url"
                  value={targetUrl}
                  aria-invalid={Boolean(urlError)}
                  aria-describedby={urlError ? 'buff-target-help buff-target-error' : 'buff-target-help'}
                  onChange={(event) => {
                    setTargetUrl(event.target.value);
                    if (urlError) setUrlError(null);
                    setSubmittedNotice(false);
                  }}
                  placeholder="https://…"
                  className="buff-control h-11 w-full pl-10 pr-4 text-sm placeholder:text-[#7c8eb5]"
                />
              </div>
              <p id="buff-target-help" className="text-xs text-[#9fb0d4]">
                Đảm bảo tài khoản và bài viết đang bật công khai trước khi gửi yêu cầu.
              </p>
              {urlError && (
                <p id="buff-target-error" role="alert" className="text-xs font-semibold text-rose-300">
                  {urlError}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="buff-quantity" className="text-sm font-bold text-[#f1f5ff]">
                Số lượng cần tăng
              </label>
              <input
                id="buff-quantity"
                type="number"
                min={activeService.minQty}
                max={activeService.maxQty}
                step={100}
                value={quantity}
                aria-describedby="buff-quantity-help"
                onChange={(event) => {
                  const next = Number(event.target.value) || activeService.minQty;
                  setQuantity(next);
                  setSubmittedNotice(false);
                }}
                className="buff-control h-11 w-full px-4 font-mono text-sm font-bold tabular-nums"
              />
              <p id="buff-quantity-help" className="text-xs text-[#9fb0d4]">
                Giới hạn từ {activeService.minQty.toLocaleString('vi-VN')} đến{' '}
                {activeService.maxQty.toLocaleString('vi-VN')} {activeService.unitLabel}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button type="submit" variant="primary" size="lg" className="rounded-xl">
                Kiểm tra cấu hình đơn
              </Button>
              <Link
                to={APP_CONSTANTS.ROUTES.CONTACT}
                className="rounded-lg px-2 py-2 text-sm font-semibold text-sky-300 underline-offset-4 hover:text-sky-200 hover:underline"
              >
                Nhờ chủ shop tư vấn
              </Link>
            </div>

            {submittedNotice && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-sky-400/35 bg-sky-950/50 p-4 text-sm text-sky-100"
              >
                <CheckCircle aria-hidden="true" size={20} weight="fill" className="mt-0.5 shrink-0 text-sky-300" />
                <div>
                  <div className="font-bold">Cấu hình yêu cầu hợp lệ</div>
                  <p className="mt-0.5 text-xs leading-relaxed text-sky-100/90">
                    Bạn có thể liên hệ chủ shop để đặt dịch vụ theo cấu hình này.
                  </p>
                </div>
              </div>
            )}
          </form>

          <aside className="flex min-w-0 flex-col gap-5">
            <div className="buff-panel p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
                  <TrendUp aria-hidden="true" size={18} weight="duotone" />
                </div>
                <h2 className="text-lg font-extrabold text-[#f1f5ff]">Tóm tắt yêu cầu</h2>
              </div>

              <dl className="divide-y divide-sky-300/15 text-sm [&>div]:gap-3 [&_dd]:text-right">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[#9fb0d4]">Nền tảng</dt>
                  <dd className="font-bold text-[#f1f5ff]">{platformLabel}</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[#9fb0d4]">Dịch vụ</dt>
                  <dd className="font-bold text-[#f1f5ff]">{activeService.label}</dd>
                </div>
                <div className="flex items-center justify-between py-3">
                  <dt className="text-[#9fb0d4]">Số lượng</dt>
                  <dd className="font-mono font-bold tabular-nums text-sky-300">
                    {quantity.toLocaleString('vi-VN')} {activeService.unitLabel}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="buff-panel p-5 sm:p-6">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-[#f1f5ff]">
                <Info aria-hidden="true" size={18} weight="duotone" className="text-sky-300" />
                <span>Lưu ý khi chạy Buff</span>
              </h2>
              <ul className="space-y-2 text-xs leading-relaxed text-[#b4c2e0]">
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
