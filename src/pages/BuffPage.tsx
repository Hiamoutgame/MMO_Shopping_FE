import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, ListChecks, TrendUp } from '@phosphor-icons/react';
import { chungSucApi } from '../common/apis/chungSucApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { BUFF_TYPE_LABELS, platformLabel } from '../common/libs/chungSucRequest';
import type { CampaignDto } from '../common/models/chungSuc';
import { useAuthStore } from '../common/stores/useAuthStore';
import { BuffOrderForm } from '../components/BuffOrderForm/BuffOrderForm';
import { Button } from '../components/Button/Button';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { MyBuffRequests } from '../components/MyBuffRequests/MyBuffRequests';
import './BuffPage.css';

function BuffOrderPanel({
  campaigns,
  onCreated,
}: {
  campaigns: CampaignDto[];
  onCreated: () => void;
}) {
  const [selectedId, setSelectedId] = useState(campaigns[0].id);
  const selected = campaigns.find((item) => item.id === selectedId) ?? campaigns[0];
  const platforms = [...new Set(campaigns.map((item) => item.platform))];
  const packages = campaigns.filter((item) => item.platform === selected.platform);

  return (
    <div className="buff-panel flex min-w-0 flex-col gap-6 p-5 sm:p-8">
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-bold text-[#f1f5ff]">Nền tảng</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {platforms.map((platform) => (
            <button
              key={platform}
              type="button"
              aria-pressed={platform === selected.platform}
              onClick={() =>
                setSelectedId(campaigns.find((item) => item.platform === platform)!.id)
              }
              className="buff-control min-h-11 cursor-pointer px-2 text-sm font-bold"
            >
              {platformLabel(platform)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-bold text-[#f1f5ff]">Gói tương tác</legend>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {packages.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === selected.id}
              onClick={() => setSelectedId(item.id)}
              className="buff-control flex min-h-11 cursor-pointer flex-col items-start px-3 py-2.5 text-left text-sm font-bold"
            >
              <span>{item.name}</span>
              <span className="text-xs font-medium text-[#9fb0d4]">
                {BUFF_TYPE_LABELS[item.buffType]}
              </span>
            </button>
          ))}
        </div>
        {selected.description && (
          <p className="mt-2 text-xs leading-relaxed text-[#9fb0d4]">{selected.description}</p>
        )}
      </fieldset>

      <BuffOrderForm key={selected.id} campaign={selected} onCreated={onCreated} />
    </div>
  );
}

export default function BuffPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [campaigns, setCampaigns] = useState<CampaignDto[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [requestsKey, setRequestsKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    chungSucApi
      .activeCampaigns()
      .then((items) => !cancelled && setCampaigns(items))
      .catch(
        (reason: unknown) =>
          !cancelled && setError(readApiError(reason, 'Không thể tải danh sách gói.')),
      );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setError('');
    setAttempt((value) => value + 1);
  };

  return (
    <div className="buff-page w-full pb-12 text-[#f1f5ff] sm:pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto max-w-2xl py-12 text-center sm:py-16">
          <h1 className="hero-enter text-4xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-5xl">
            Buff tương tác <span className="galaxy-gradient-text">đa nền tảng</span>
          </h1>
          <p className="hero-enter hero-enter-delay-1 mx-auto mt-4 max-w-lg text-sm leading-relaxed text-[#b4c2e0] sm:text-base">
            Chọn nền tảng, gói tương tác và nhập đường dẫn công khai để gửi yêu cầu.
          </p>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {error ? (
            <div className="buff-panel flex flex-col items-start gap-3 p-5 sm:p-8">
              <p role="alert" className="text-sm text-rose-300">
                {error}
              </p>
              <Button type="button" variant="secondary" size="sm" onClick={retry}>
                Thử lại
              </Button>
            </div>
          ) : !campaigns ? (
            <p className="buff-panel p-5 text-sm text-[#b4c2e0] sm:p-8">Đang tải các gói...</p>
          ) : campaigns.length === 0 ? (
            <EmptyState
              icon={<TrendUp size={26} weight="duotone" />}
              title="Chưa có gói đang mở"
              description="Các gói tương tác sẽ hiện ở đây khi shop mở. Bạn có thể nhắn chủ shop để được tư vấn."
              action={
                <Link to={APP_CONSTANTS.ROUTES.CONTACT}>
                  <Button type="button" variant="secondary">
                    Liên hệ chủ shop
                  </Button>
                </Link>
              }
            />
          ) : (
            <BuffOrderPanel
              campaigns={campaigns}
              onCreated={() => setRequestsKey((key) => key + 1)}
            />
          )}

          <aside className="flex min-w-0 flex-col gap-5">
            {isAuthenticated && (
              <div className="buff-panel p-5 sm:p-6">
                <h2 className="mb-3 flex items-center gap-2.5 text-lg font-extrabold text-[#f1f5ff]">
                  <ListChecks aria-hidden="true" size={20} weight="duotone" className="text-sky-300" />
                  Yêu cầu của tôi
                </h2>
                <MyBuffRequests reloadKey={requestsKey} />
              </div>
            )}

            <div className="buff-panel p-5 sm:p-6">
              <h2 className="mb-2 flex items-center gap-2 text-sm font-bold text-[#f1f5ff]">
                <Info aria-hidden="true" size={18} weight="duotone" className="text-sky-300" />
                <span>Lưu ý khi chạy Buff</span>
              </h2>
              <ul className="space-y-2 text-xs leading-relaxed text-[#b4c2e0]">
                <li>Không đổi tên người dùng hoặc chuyển sang chế độ riêng tư trong lúc đơn đang chạy.</li>
                <li>Không đặt nhiều đơn cùng lúc cho cùng một đường dẫn để tránh sai lệch bộ đếm.</li>
                <li>Chỉ hủy được yêu cầu khi còn ở trạng thái chờ xử lý.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
