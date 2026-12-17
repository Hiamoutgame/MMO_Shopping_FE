import { useEffect, useState } from 'react';
import { adminInventoryApi } from '../../common/apis/adminApi';
import { warrantyApi } from '../../common/apis/warrantyApi';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatDateTime, formatShortId } from '../../common/libs/formatter';
import { labelOf, WARRANTY_STATUS_LABELS } from '../../common/libs/labels';
import type { AdminInventoryItemDto } from '../../common/models/admin';
import type {
  AdminWarrantyClaimEnriched,
  ResolveWarrantyClaimRequest,
} from '../../common/models/warranty';
import { AdminModal } from '../AdminModal/AdminModal';
import { AdminDetailGrid } from '../AdminForm/AdminForm';
import { Button } from '../Button/Button';
import { ShortId } from '../ShortId/ShortId';
import { StatusBadge } from '../StatusBadge/StatusBadge';

export interface AdminClaimResolveModalProps {
  claim: AdminWarrantyClaimEnriched | null;
  onClose: () => void;
  onResolved: (updated: AdminWarrantyClaimEnriched) => void;
}

type ResolveAction = 'APPROVE_ONLY' | 'FULFILL_REPLACE' | 'REJECT';

function AdminClaimResolveBody({
  claim,
  onClose,
  onResolved,
}: {
  claim: AdminWarrantyClaimEnriched;
  onClose: () => void;
  onResolved: (updated: AdminWarrantyClaimEnriched) => void;
}) {
  const [action, setAction] = useState<ResolveAction>(
    claim.status === 'APPROVED' ? 'FULFILL_REPLACE' : 'APPROVE_ONLY',
  );
  const [rejectionReason, setRejectionReason] = useState('');
  const [stockItems, setStockItems] = useState<AdminInventoryItemDto[]>([]);
  const [stockLoading, setStockLoading] = useState(true);
  const [stockError, setStockError] = useState<string | null>(null);
  const [selectedStockId, setSelectedStockId] = useState('');
  const [reloadStockKey, setReloadStockKey] = useState(0);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isClosed =
    claim.status === 'FULFILLED' ||
    claim.status === 'REJECTED' ||
    claim.status === 'CANCELLED';

  useEffect(() => {
    if (isClosed) return;
    let cancelled = false;
    adminInventoryApi
      .items({ status: 'AVAILABLE', page: 1, pageSize: 50 })
      .then((res) => {
        if (cancelled) return;
        setStockItems(res.items);
        setSelectedStockId(res.items[0]?.id ?? '');
        setStockError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setStockError(getAdminErrorMessage(err, 'Không thể tải danh sách kho khả dụng.'));
          setStockItems([]);
          setSelectedStockId('');
        }
      })
      .finally(() => {
        if (!cancelled) setStockLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [claim.id, isClosed, reloadStockKey]);

  const canSubmit =
    !isClosed &&
    !submitting &&
    (action === 'APPROVE_ONLY' ||
      (action === 'REJECT' && rejectionReason.trim().length >= 3) ||
      (action === 'FULFILL_REPLACE' && Boolean(selectedStockId)));

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);

    try {
      let payload: ResolveWarrantyClaimRequest;
      if (action === 'APPROVE_ONLY') {
        payload = { status: 'APPROVED' };
      } else if (action === 'REJECT') {
        payload = { status: 'REJECTED', reason: rejectionReason.trim() };
      } else {
        payload = { status: 'FULFILLED', replacementInventoryItemId: selectedStockId };
      }

      await warrantyApi.resolveAdminClaim(claim.id, payload);
      const { warrantyClaim } = await warrantyApi.getAdminClaim(claim.id);
      const [enriched] = await warrantyApi.enrichClaimsWithCustomers([warrantyClaim]);
      window.dispatchEvent(new Event('mmo:claims-updated'));
      onResolved(enriched ?? warrantyClaim);
      onClose();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể cập nhật trạng thái khiếu nại.'));
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const selectedStock = stockItems.find((item) => item.id === selectedStockId);

  return (
    <AdminModal
      open
      title={`Chi tiết khiếu nại ${formatShortId(claim.id)}`}
      description={
        claim.customerEmail
          ? `Khách: ${claim.customerName || '-'} (${claim.customerEmail})`
          : `Account ID: ${formatShortId(claim.accountId)}`
      }
      onClose={() => {
        if (!submitting) onClose();
      }}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#07080D] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
            <span>ID sản phẩm trong đơn:</span>
            <ShortId value={claim.orderItemId} className="text-white" />
          </div>
          <StatusBadge
            tone={
              claim.status === 'FULFILLED'
                ? 'green'
                : claim.status === 'REJECTED'
                  ? 'red'
                  : claim.status === 'APPROVED'
                    ? 'blue'
                    : claim.status === 'CANCELLED'
                      ? 'gray'
                      : 'amber'
            }
            label={labelOf(WARRANTY_STATUS_LABELS, claim.status)}
          />
        </div>

        <AdminDetailGrid
          items={[
            { label: 'ID khiếu nại', value: <ShortId value={claim.id} /> },
            { label: 'ID tài khoản', value: <ShortId value={claim.accountId} /> },
            { label: 'ID sản phẩm trong đơn', value: <ShortId value={claim.orderItemId} /> },
            { label: 'Kho gốc', value: <ShortId value={claim.originalInventoryItemId} /> },
            { label: 'Kho thay thế', value: <ShortId value={claim.replacementInventoryItemId} /> },
            { label: 'Ghi chú Admin', value: claim.adminNote },
            { label: 'Tạo lúc', value: formatDateTime(claim.createdAt) },
            { label: 'Xử lý lúc', value: claim.resolvedAt ? formatDateTime(claim.resolvedAt) : null },
          ]}
        />

        <div className="rounded-xl border border-white/10 bg-[#07080D] p-3.5 text-xs">
          <span className="block font-bold uppercase text-[#94A3B8]">Lý do khách gửi</span>
          <p className="mt-1 whitespace-pre-wrap text-[#DCE4F8]">{claim.reason}</p>
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-[#FF5C5C]">
            {error}
          </p>
        )}

        {isClosed ? (
          <div className="rounded-xl border border-white/10 bg-[#07080D] p-3.5 text-xs text-[#94A3B8]">
            Khiếu nại đã ở trạng thái kết thúc ({labelOf(WARRANTY_STATUS_LABELS, claim.status)}), backend
            không cho phép thay đổi tiếp (409).
          </div>
        ) : (
          <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#07080D] p-4">
            <h3 className="text-sm font-bold text-white">Xử lý khiếu nại</h3>

            <div className="flex flex-wrap gap-2">
              {claim.status === 'REQUESTED' && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setAction('APPROVE_ONLY');
                    setConfirmOpen(false);
                  }}
                  className={`min-h-11 rounded-full px-4 text-xs font-bold cursor-pointer ${
                    action === 'APPROVE_ONLY'
                      ? 'bg-sky-500 text-slate-950'
                      : 'border border-white/15 text-[#94A3B8]'
                  }`}
                >
                  Duyệt (chờ xử lý tiếp)
                </button>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setAction('FULFILL_REPLACE');
                  setConfirmOpen(false);
                }}
                className={`min-h-11 rounded-full px-4 text-xs font-bold cursor-pointer ${
                  action === 'FULFILL_REPLACE'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'border border-white/15 text-[#94A3B8]'
                }`}
              >
                Cấp lại tài khoản từ kho
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => {
                  setAction('REJECT');
                  setConfirmOpen(false);
                }}
                className={`min-h-11 rounded-full px-4 text-xs font-bold cursor-pointer ${
                  action === 'REJECT'
                    ? 'bg-rose-500 text-white'
                    : 'border border-white/15 text-[#94A3B8]'
                }`}
              >
                Từ chối
              </button>
            </div>

            {action === 'FULFILL_REPLACE' && (
              <div className="flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#94A3B8]">
                    Chọn tài khoản còn hàng trong kho (bắt buộc để hoàn tất):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStockLoading(true);
                      setReloadStockKey((n) => n + 1);
                    }}
                    className="text-sky-400 hover:underline cursor-pointer"
                  >
                    Tải lại kho
                  </button>
                </div>

                {stockLoading ? (
                  <div className="py-3 text-[#94A3B8]">Đang tải danh sách kho AVAILABLE...</div>
                ) : stockError ? (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-200">
                    {stockError}
                  </div>
                ) : stockItems.length === 0 ? (
                  <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
                    Hiện không có inventory item nào ở trạng thái AVAILABLE để cấp lại.
                  </div>
                ) : (
                  <div className="flex max-h-52 flex-col gap-2 overflow-y-auto pr-1">
                    {stockItems.map((stock) => {
                      const picked = stock.id === selectedStockId;
                      const niche = stock.publicMetadata?.niche
                        ? ` · ${stock.publicMetadata.niche}`
                        : '';
                      const followers =
                        stock.publicMetadata?.followerCount !== undefined
                          ? ` · ${stock.publicMetadata.followerCount} follow`
                          : '';
                      return (
                        <button
                          key={stock.id}
                          type="button"
                          onClick={() => setSelectedStockId(stock.id)}
                          className={`flex min-h-11 w-full items-center justify-between rounded-xl border px-3.5 text-left cursor-pointer ${
                            picked
                              ? 'border-sky-400 bg-sky-500/15 text-white'
                              : 'border-white/10 text-[#CBD5E1]'
                          }`}
                        >
                          <span className="font-mono font-bold" title={stock.id}>
                            {stock.product?.name ? `${stock.product.name} · ` : ''}
                            {formatShortId(stock.id)}
                            {niche}
                            {followers}
                          </span>
                          <span className="text-emerald-300">AVAILABLE</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {action === 'REJECT' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-reject-reason" className="text-xs font-bold text-[#94A3B8]">
                  Lý do từ chối (tối thiểu 3 ký tự)
                </label>
                <input
                  id="admin-reject-reason"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Nhập lý do từ chối..."
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#0B1020] px-3.5 text-sm text-white outline-none focus:border-sky-400"
                />
              </div>
            )}

            <p className="text-[11px] text-[#7F8BA5]">
              Lưu ý: Thao tác &quot;Đã chuyển tiền&quot; trên khiếu nại chưa có API backend (B4). Nếu
              hoàn tiền ngân hàng cho đơn hàng, vui lòng ghi nhận ở trang Đơn hàng.
            </p>

            {confirmOpen ? (
              <div className="flex flex-col gap-3 rounded-xl border border-sky-400/35 bg-[#0B1020] p-3.5 text-xs">
                <p className="font-bold text-white">
                  Xác nhận gửi yêu cầu:{' '}
                  {action === 'APPROVE_ONLY'
                    ? 'Duyệt khiếu nại (APPROVED)'
                    : action === 'REJECT'
                      ? `Từ chối khiếu nại (REJECTED) — ${rejectionReason.trim()}`
                      : `Cấp lại inventory ${selectedStock ? formatShortId(selectedStock.id) : '-'} (FULFILLED)`}
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={submitting}
                    onClick={() => setConfirmOpen(false)}
                  >
                    Quay lại
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!canSubmit}
                    onClick={() => void handleSubmit()}
                  >
                    {submitting ? 'Đang lưu...' : 'Xác nhận lưu'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex justify-end">
                <Button
                  type="button"
                  disabled={!canSubmit}
                  onClick={() => setConfirmOpen(true)}
                  className="min-h-11"
                >
                  Tiếp tục xác nhận
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminModal>
  );
}

export function AdminClaimResolveModal({
  claim,
  onClose,
  onResolved,
}: AdminClaimResolveModalProps) {
  if (!claim) return null;
  return (
    <AdminClaimResolveBody
      key={`${claim.id}-${claim.updatedAt}`}
      claim={claim}
      onClose={onClose}
      onResolved={onResolved}
    />
  );
}
