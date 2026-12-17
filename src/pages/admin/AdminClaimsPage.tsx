import { useEffect, useState } from 'react';
import { warrantyApi } from '../../common/apis/warrantyApi';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatDateTime } from '../../common/libs/formatter';
import { labelOf, WARRANTY_STATUS_LABELS } from '../../common/libs/labels';
import type { AdminWarrantyClaimEnriched, WarrantyClaimStatus } from '../../common/models/warranty';
import { AdminClaimResolveModal } from '../../components/AdminClaimResolveModal/AdminClaimResolveModal';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { Pagination } from '../../components/Pagination/Pagination';
import { ShortId } from '../../components/ShortId/ShortId';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;

const WARRANTY_STATUSES: WarrantyClaimStatus[] = [
  'REQUESTED',
  'APPROVED',
  'FULFILLED',
  'REJECTED',
  'CANCELLED',
];

const STATUS_OPTIONS: { label: string; value: WarrantyClaimStatus | '' }[] = [
  { label: 'Tất cả trạng thái', value: '' },
  ...WARRANTY_STATUSES.map((s) => ({ label: labelOf(WARRANTY_STATUS_LABELS, s), value: s })),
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

export default function AdminClaimsPage() {
  const [claims, setClaims] = useState<AdminWarrantyClaimEnriched[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [accountInput, setAccountInput] = useState('');
  const [appliedAccountId, setAppliedAccountId] = useState('');
  const [statusFilter, setStatusFilter] = useState<WarrantyClaimStatus | ''>('');
  const [selectedClaim, setSelectedClaim] = useState<AdminWarrantyClaimEnriched | null>(null);
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  useEffect(() => {
    let cancelled = false;
    warrantyApi
      .listAdminClaims({
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter || undefined,
        accountId: appliedAccountId || undefined,
      })
      .then(async (res) => {
        const enriched = await warrantyApi.enrichClaimsWithCustomers(res.items);
        if (cancelled) return;
        setClaims(enriched);
        setTotalPages(res.totalPages);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải danh sách khiếu nại.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, statusFilter, appliedAccountId, reloadKey, setError, setLoading]);

  const applyFilter = () => {
    beginRequest();
    setPage(1);
    setAppliedAccountId(accountInput.trim());
    reload();
  };

  const changePage = (nextPage: number) => {
    if (nextPage === page) return;
    beginRequest();
    setPage(nextPage);
  };

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-[20px] font-extrabold text-white">Khiếu nại / Bảo hành</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Duyệt, từ chối hoặc cấp lại tài khoản còn hàng từ kho cho các khiếu nại bảo hành.
          </p>
        </header>

        <section className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <label htmlFor="admin-claim-account" className="text-[11px] font-bold uppercase text-[#94A3B8]">
              Lọc theo ID tài khoản
            </label>
            <input
              id="admin-claim-account"
              value={accountInput}
              onChange={(e) => setAccountInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyFilter()}
              placeholder="Mã tài khoản khách hàng (tùy chọn)"
              className="h-11 w-full rounded-xl border border-white/10 bg-[#07080D] px-3.5 font-mono text-xs text-white outline-none focus:border-sky-400"
            />
          </div>

        <div className="flex flex-col gap-1.5 sm:w-60">
          <label htmlFor="admin-claim-status" className="text-[11px] font-bold uppercase text-[#94A3B8]">
            Trạng thái
          </label>
          <select
            id="admin-claim-status"
            value={statusFilter}
            onChange={(e) => {
              beginRequest();
              setPage(1);
              setStatusFilter(e.target.value as WarrantyClaimStatus | '');
            }}
            className="h-11 w-full rounded-xl border border-white/10 bg-[#07080D] px-3 text-sm text-white outline-none focus:border-sky-400"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value} className="bg-[#0B1020]">
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <Button type="button" variant="secondary" onClick={applyFilter} className="min-h-11 shrink-0">
          Áp dụng
        </Button>
      </section>

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : claims.length === 0 ? (
        <AdminEmpty title="Chưa có khiếu nại phù hợp" />
      ) : (
        <>
          <div className="flex flex-col gap-3 md:hidden">
            {claims.map((claim) => (
              <article
                key={claim.id}
                className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#0B1020] p-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sky-300">
                    <ShortId value={claim.id} />
                  </span>
                  <StatusBadge
                    tone={claimStatusTone(claim.status)}
                    label={labelOf(WARRANTY_STATUS_LABELS, claim.status)}
                  />
                </div>
                <div className="text-sm font-bold text-white">
                  {claim.customerEmail || <ShortId value={claim.accountId} />}
                </div>
                <p className="line-clamp-2 text-[#94A3B8]">{claim.reason}</p>
                <div className="flex items-center justify-between text-[#7F8BA5]">
                  <span>{formatDateTime(claim.createdAt)}</span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    {claim.replacementInventoryItemId ? (
                      <>
                        <span>Cấp lại:</span>
                        <ShortId value={claim.replacementInventoryItemId} />
                      </>
                    ) : (
                      'Chưa cấp lại'
                    )}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  onClick={() => setSelectedClaim(claim)}
                  className="mt-1 min-h-11 w-full"
                >
                  Xem &amp; Xử lý
                </Button>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-xl border border-white/10 bg-[#0B1020] md:block">
            <table className="w-full min-w-[920px] text-left text-[13px]">
              <thead className="border-b border-white/10 text-[11px] uppercase tracking-wider text-[#566079]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Thời gian</th>
                  <th className="px-4 py-3 font-semibold">Khách</th>
                  <th className="px-4 py-3 font-semibold">Sản phẩm trong đơn</th>
                  <th className="px-4 py-3 font-semibold">Lý do</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Kho thay thế</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {claims.map((claim) => (
                  <tr key={claim.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(claim.createdAt)}</td>
                    <td className="px-4 py-3 text-[#DCE4F8]">
                      <div>{claim.customerEmail || '-'}</div>
                      <div className="text-[11px] text-[#566079]">
                        <ShortId value={claim.accountId} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-sky-300">
                      <ShortId value={claim.orderItemId} />
                    </td>
                    <td className="max-w-xs truncate px-4 py-3 text-[#CBD5E1]" title={claim.reason}>
                      {claim.reason}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={claimStatusTone(claim.status)}
                        label={labelOf(WARRANTY_STATUS_LABELS, claim.status)}
                      />
                    </td>
                    <td className="px-4 py-3 text-[12px] text-[#94A3B8]">
                      <ShortId value={claim.replacementInventoryItemId} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedClaim(claim)}
                        className="min-h-9 font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                      >
                        {claim.status === 'REQUESTED' || claim.status === 'APPROVED' ? 'Xử lý' : 'Xem'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={changePage} />

      <AdminClaimResolveModal
        claim={selectedClaim}
        onClose={() => setSelectedClaim(null)}
        onResolved={(updated) => {
          setClaims((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        }}
      />
    </div>
  );
}
