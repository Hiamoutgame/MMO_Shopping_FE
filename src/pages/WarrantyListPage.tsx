import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, ShieldWarning } from '@phosphor-icons/react';
import { warrantyApi } from '../common/apis/warrantyApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { formatDateTime } from '../common/libs/formatter';
import { labelOf, WARRANTY_STATUS_LABELS } from '../common/libs/labels';
import type { AdminWarrantyClaim, WarrantyClaimStatus } from '../common/models/warranty';
import { Button } from '../components/Button/Button';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { Pagination } from '../components/Pagination/Pagination';
import { StatusBadge, type StatusTone } from '../components/StatusBadge/StatusBadge';

const PAGE_SIZE = 5;

const STATUS_FILTERS: { label: string; value: WarrantyClaimStatus | '' }[] = [
  { label: 'Tất cả trạng thái', value: '' },
  { label: 'Chờ xử lý', value: 'REQUESTED' },
  { label: 'Đã duyệt', value: 'APPROVED' },
  { label: 'Đã xử lý', value: 'FULFILLED' },
  { label: 'Từ chối', value: 'REJECTED' },
  { label: 'Đã hủy', value: 'CANCELLED' },
];

function claimStatusTone(status: WarrantyClaimStatus): StatusTone {
  switch (status) {
    case 'FULFILLED':
      return 'green';
    case 'REQUESTED':
      return 'amber';
    case 'APPROVED':
      return 'blue';
    case 'REJECTED':
      return 'red';
    case 'CANCELLED':
    default:
      return 'gray';
  }
}

export default function WarrantyListPage() {
  const { claimId } = useParams<{ claimId?: string }>();
  const navigate = useNavigate();

  const [claims, setClaims] = useState<AdminWarrantyClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<WarrantyClaimStatus | ''>('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(claimId ?? null);

  useEffect(() => {
    let cancelled = false;
    warrantyApi
      .listMyClaims({ page: 1, pageSize: 50 })
      .then((res) => {
        if (cancelled) return;
        const sorted = [...res.items].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setClaims(sorted);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(readApiError(err, 'Không thể tải danh sách khiếu nại.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadCount]);

  const effectiveSelectedId = claimId ?? selectedId;

  const filteredClaims = useMemo(() => {
    const q = search.trim().toLowerCase();
    return claims.filter((item) => {
      const matchStatus = !statusFilter || item.status === statusFilter;
      const matchQuery =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.orderItemId.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [claims, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredClaims.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedClaims = useMemo(
    () => filteredClaims.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredClaims, safePage],
  );

  const activeClaim = useMemo(
    () =>
      claims.find((c) => c.id === effectiveSelectedId) ??
      pagedClaims[0] ??
      filteredClaims[0] ??
      null,
    [claims, effectiveSelectedId, pagedClaims, filteredClaims],
  );

  const handleSelectClaim = (claim: AdminWarrantyClaim) => {
    setSelectedId(claim.id);
    navigate(`${APP_CONSTANTS.ROUTES.WARRANTIES}/${claim.id}`);
  };

  const isMobileDetailOpen = Boolean(claimId);

  const detailPanel = activeClaim ? (
    <section className="galaxy-glass flex min-w-0 flex-col gap-5 rounded-2xl p-4 sm:p-6">
      {isMobileDetailOpen && (
        <button
          type="button"
          onClick={() => navigate(APP_CONSTANTS.ROUTES.WARRANTIES)}
          className="inline-flex min-h-11 items-center gap-1.5 self-start rounded-full border border-sky-300/25 bg-[#0c142b]/85 px-4 text-xs font-semibold text-[#e2ecff] lg:hidden cursor-pointer"
        >
          <ArrowLeft size={14} weight="bold" />
          <span>Quay lại danh sách</span>
        </button>
      )}

      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-sky-300/15 pb-4">
        <div className="min-w-0">
          <span className="font-mono text-xs font-bold text-sky-300">
            #{activeClaim.id.slice(0, 8)}
          </span>
          <h2 className="break-words text-lg font-extrabold text-[#f1f5ff]">
            Order Item #{activeClaim.orderItemId.slice(0, 8)}
          </h2>
          <p className="mt-0.5 font-mono text-xs text-[#9fb0d4]">
            Tạo lúc: {formatDateTime(activeClaim.createdAt)}
          </p>
        </div>
        <StatusBadge
          tone={claimStatusTone(activeClaim.status)}
          label={labelOf(WARRANTY_STATUS_LABELS, activeClaim.status)}
        />
      </header>

      <div className="rounded-xl border border-sky-300/15 bg-[#060b18]/80 p-3.5 text-xs leading-relaxed text-[#d8e3ff]">
        <span className="mb-1 block text-[11px] font-bold uppercase text-[#7c8eb5]">
          Nội dung khiếu nại
        </span>
        {activeClaim.reason}
      </div>

      <div className="flex flex-col gap-2 text-xs">
        <h3 className="font-bold uppercase tracking-wider text-[#9fb0d4]">Tiến trình xử lý</h3>
        <div className="flex flex-col gap-1.5 rounded-xl border border-sky-300/15 bg-[#060b18]/70 p-3.5 text-[#d8e3ff]">
          <div>• Gửi yêu cầu: {formatDateTime(activeClaim.createdAt)}</div>
          <div>• Cập nhật gần nhất: {formatDateTime(activeClaim.updatedAt)}</div>
          {activeClaim.resolvedAt && (
            <div>• Hoàn tất / Đóng lúc: {formatDateTime(activeClaim.resolvedAt)}</div>
          )}
        </div>
      </div>

      {activeClaim.status === 'FULFILLED' && activeClaim.replacementInventoryItemId && (
        <div className="flex flex-col gap-3 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-4">
          <div className="text-xs font-bold text-emerald-200">
            Kết quả: Đã cấp lại tài khoản thay thế
          </div>
          <p className="text-xs text-[#d8e3ff]">
            Mã inventory thay thế:{' '}
            <strong className="font-mono text-white">
              {activeClaim.replacementInventoryItemId}
            </strong>
          </p>
          <Link to={APP_CONSTANTS.ROUTES.ORDERS} className="self-start">
            <Button type="button" variant="primary" size="sm" className="min-h-11">
              Xem đơn hàng
            </Button>
          </Link>
        </div>
      )}

      {activeClaim.status === 'REJECTED' && (
        <div className="flex flex-col gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-xs">
          <div className="font-bold text-rose-200">Kết quả: Từ chối bảo hành</div>
          <p className="leading-relaxed text-[#d8e3ff]">
            Ghi chú: {activeClaim.adminNote || 'Không đủ điều kiện bảo hành.'}
          </p>
        </div>
      )}
    </section>
  ) : null;

  return (
    <PageContainer className="flex max-w-6xl flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
            Khiếu nại / Bảo hành
          </h1>
          <p className="mt-1 text-xs text-[#b4c2e0] sm:text-sm">
            Theo dõi trạng thái xử lý và kết quả bảo hành theo từng đơn hàng.
          </p>
        </div>
        <Link to={APP_CONSTANTS.ROUTES.WARRANTY_NEW}>
          <Button type="button" variant="primary" size="md" className="min-h-11">
            <Plus size={16} weight="bold" />
            Gửi khiếu nại mới
          </Button>
        </Link>
      </header>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          <span>{error}</span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setLoading(true);
              setError(null);
              setReloadCount((n) => n + 1);
            }}
          >
            Thử lại
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((slot) => (
            <div key={slot} className="galaxy-glass h-24 animate-pulse rounded-2xl p-4" />
          ))}
        </div>
      ) : claims.length === 0 ? (
        <EmptyState
          icon={<ShieldWarning size={28} weight="duotone" />}
          title="Bạn chưa có khiếu nại nào"
          description="Khi tài khoản đã mua gặp sự cố trong hạn bảo hành, bạn có thể gửi yêu cầu tại đây."
          action={
            <Link to={APP_CONSTANTS.ROUTES.WARRANTY_NEW}>
              <Button type="button" variant="primary">
                Gửi khiếu nại ngay
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <div
            className={`galaxy-glass flex min-w-0 flex-col gap-2.5 rounded-2xl p-3.5 sm:flex-row sm:items-center ${
              isMobileDetailOpen ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã khiếu nại, mã item hoặc nội dung..."
              className="h-11 w-full min-w-0 flex-1 rounded-xl border border-sky-300/20 bg-[#060b18]/85 px-3.5 text-xs text-[#f1f5ff] outline-none placeholder:text-[#7c8eb5] focus:border-sky-400"
            />
            <select
              aria-label="Lọc theo trạng thái khiếu nại"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value as WarrantyClaimStatus | '');
                setPage(1);
              }}
              className="h-11 w-full min-w-0 rounded-xl border border-sky-300/20 bg-[#060b18]/85 px-3 text-xs text-[#f1f5ff] outline-none focus:border-sky-400 sm:w-48"
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt.label} value={opt.value} className="bg-[#0b1224] text-[#f1f5ff]">
                  {opt.label}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setPage(1);
              }}
              className="min-h-11 w-full shrink-0 sm:w-auto"
            >
              Đặt lại
            </Button>
          </div>

          <div className="flex min-w-0 flex-col gap-6 lg:flex-row lg:items-start">
            <div
              className={`flex min-w-0 flex-col gap-3 lg:w-[44%] lg:shrink-0 ${
                isMobileDetailOpen ? 'hidden lg:flex' : 'flex'
              }`}
            >
              {pagedClaims.length === 0 ? (
                <div className="galaxy-glass rounded-2xl p-8 text-center text-xs text-[#b4c2e0]">
                  Không có khiếu nại nào khớp bộ lọc.
                </div>
              ) : (
                pagedClaims.map((claim) => {
                  const isActive = activeClaim?.id === claim.id;
                  return (
                    <button
                      key={claim.id}
                      type="button"
                      onClick={() => handleSelectClaim(claim)}
                      className={`galaxy-glass flex w-full min-w-0 flex-col gap-1.5 rounded-2xl p-4 text-left transition-[border-color] duration-150 cursor-pointer ${
                        isActive ? 'lg:border-[#0ea5e9]' : 'hover:border-sky-300/40'
                      }`}
                    >
                      <div className="flex w-full flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-sky-300">
                          #{claim.id.slice(0, 8)}
                        </span>
                        <StatusBadge
                          tone={claimStatusTone(claim.status)}
                          label={labelOf(WARRANTY_STATUS_LABELS, claim.status)}
                        />
                      </div>
                      <div className="line-clamp-2 break-words text-sm font-bold text-[#f1f5ff]">
                        {claim.reason}
                      </div>
                      <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-[#b4c2e0]">
                        <span className="font-mono">Item #{claim.orderItemId.slice(0, 8)}</span>
                        <span className="font-mono text-[11px] text-[#7c8eb5]">
                          {formatDateTime(claim.createdAt)}
                        </span>
                      </div>
                      <span className="pt-1 text-[11px] font-bold text-sky-300 lg:hidden">
                        Bấm để xem chi tiết →
                      </span>
                    </button>
                  );
                })
              )}

              {filteredClaims.length > PAGE_SIZE && (
                <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
                  <span className="text-xs text-[#7c8eb5]">
                    {filteredClaims.length} khiếu nại · {PAGE_SIZE} thẻ/trang
                  </span>
                  <Pagination page={safePage} totalPages={totalPages} onChange={setPage} />
                </div>
              )}
            </div>

            <div className={`min-w-0 flex-1 ${isMobileDetailOpen ? 'block' : 'hidden lg:block'}`}>
              {detailPanel}
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
