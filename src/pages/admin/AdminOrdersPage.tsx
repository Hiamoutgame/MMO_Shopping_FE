import { useEffect, useState } from 'react';
import { adminCommerceApi } from '../../common/apis/adminApi';
import type {
  AdminOrderDto,
  AdminOrderQuery,
  OrderStatus,
  PaymentStatus,
} from '../../common/models/admin';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import { orderStatusTone } from '../../common/libs/adminStatus';
import {
  labelOf,
  ORDER_PAYMENT_STATUS_LABELS,
  ORDER_STATUS_LABELS,
} from '../../common/libs/labels';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { Pagination } from '../../components/Pagination/Pagination';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import {
  AdminDetailGrid,
  AdminField,
  AdminSelectField,
} from '../../components/AdminForm/AdminForm';
import {
  PaymentMethodBadge,
  type OrderPaymentMethod,
} from '../../components/PaymentMethodBadge/PaymentMethodBadge';
import { ShortId } from '../../components/ShortId/ShortId';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;
const EMPTY_REFUND = { amount: '', reason: '', bankReference: '' };
const ORDER_STATUSES: OrderStatus[] = [
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'CANCELLED',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
];
const PAYMENT_STATUSES: PaymentStatus[] = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

function inferPaymentMethod(order: AdminOrderDto): OrderPaymentMethod {
  if (order.paymentMethod === 'SEPAY_DIRECT') return 'QR';
  if (order.paymentMethod === 'WALLET') return 'WALLET';
  return order.orderType.toUpperCase().includes('QR') ? 'QR' : 'WALLET';
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [searchFilter, setSearchFilter] = useState('');
  const [appliedSearchFilter, setAppliedSearchFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<PaymentStatus | ''>('');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<'WALLET' | 'SEPAY_DIRECT' | ''>('');
  const [accountFilter, setAccountFilter] = useState('');
  const [appliedAccountFilter, setAppliedAccountFilter] = useState('');
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<AdminOrderDto | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('PENDING');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [refunding, setRefunding] = useState<AdminOrderDto | null>(null);
  const [refundForm, setRefundForm] = useState(EMPTY_REFUND);
  const [refundError, setRefundError] = useState<string | null>(null);
  const [refundLoading, setRefundLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const query: AdminOrderQuery = { page, pageSize: PAGE_SIZE };
    if (appliedSearchFilter) query.search = appliedSearchFilter;
    if (statusFilter) query.status = statusFilter;
    if (paymentStatusFilter) query.paymentStatus = paymentStatusFilter;
    if (paymentMethodFilter) query.paymentMethod = paymentMethodFilter;
    if (appliedAccountFilter) query.accountId = appliedAccountFilter;

    adminCommerceApi
      .orders(query)
      .then((res) => {
        if (!cancelled) {
          setOrders(res.items);
          setTotalPages(res.totalPages);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải danh sách đơn hàng.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    appliedAccountFilter,
    appliedSearchFilter,
    page,
    paymentMethodFilter,
    paymentStatusFilter,
    reloadKey,
    setError,
    setLoading,
    statusFilter,
  ]);

  const applyFilters = () => {
    beginRequest();
    setPage(1);
    setAppliedSearchFilter(searchFilter.trim());
    setAppliedAccountFilter(accountFilter.trim());
    reload();
  };

  const changePage = (nextPage: number) => {
    if (nextPage === page) return;
    beginRequest();
    setPage(nextPage);
  };

  const openOrder = async (order: AdminOrderDto) => {
    setSelected(order);
    setDetailError(null);
    setStatusError(null);
    setNextStatus(order.status);
    try {
      const res = await adminCommerceApi.order(order.id);
      setSelected(res.order);
      setNextStatus(res.order.status);
    } catch (err) {
      setDetailError(getAdminErrorMessage(err, 'Không thể tải chi tiết đơn hàng.'));
    }
  };

  const updateStatus = async () => {
    if (!selected) return;
    setStatusLoading(true);
    setStatusError(null);
    try {
      const res = await adminCommerceApi.updateOrderStatus(selected.id, nextStatus);
      setSelected(res.order);
      setOrders((current) => current.map((order) => (order.id === res.order.id ? res.order : order)));
    } catch (err) {
      setStatusError(getAdminErrorMessage(err, 'Không thể cập nhật trạng thái đơn.'));
    } finally {
      setStatusLoading(false);
    }
  };

  const closeRefund = () => {
    setRefunding(null);
    setRefundForm(EMPTY_REFUND);
    setRefundError(null);
  };

  const refundReady =
    refundForm.reason.trim().length >= 3 && refundForm.bankReference.trim().length >= 3;

  const confirmRefund = async () => {
    if (!refunding) return;
    const amount = refundForm.amount.trim();
    setRefundLoading(true);
    setRefundError(null);
    try {
      const res = await adminCommerceApi.refundOrder(refunding.id, {
        ...(amount ? { amount } : {}),
        reason: refundForm.reason.trim(),
        bankReference: refundForm.bankReference.trim(),
      });
      closeRefund();
      setSelected((current) => (current?.id === res.order.id ? res.order : current));
      reload();
    } catch (err) {
      setRefundError(getAdminErrorMessage(err, 'Không thể ghi nhận chuyển tiền.'));
    } finally {
      setRefundLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-[20px] font-extrabold text-white">Đơn hàng</h1>
        <p className="mt-1 text-[13px] text-[#94A3B8]">
          Quản lý đơn hàng, cách thanh toán (Ví / QR) và theo dõi dòng tiền thu - chi.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-6">
        <AdminField
          label="Tìm mã đơn / email / mã TT"
          value={searchFilter}
          placeholder="ORD..., email, MMO..."
          onChange={(e) => setSearchFilter(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
        />
        <AdminField
          label="ID tài khoản / Email"
          value={accountFilter}
          onChange={(e) => setAccountFilter(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
        />
        <AdminSelectField
          label="Trạng thái đơn"
          value={statusFilter}
          onChange={(e) => {
            beginRequest();
            setPage(1);
            setStatusFilter(e.target.value as OrderStatus | '');
          }}
          options={[
            { label: 'Tất cả trạng thái', value: '' },
            ...ORDER_STATUSES.map((status) => ({ label: labelOf(ORDER_STATUS_LABELS, status), value: status })),
          ]}
        />
        <AdminSelectField
          label="Thanh toán"
          value={paymentStatusFilter}
          onChange={(e) => {
            beginRequest();
            setPage(1);
            setPaymentStatusFilter(e.target.value as PaymentStatus | '');
          }}
          options={[
            { label: 'Tất cả', value: '' },
            ...PAYMENT_STATUSES.map((status) => ({ label: labelOf(ORDER_PAYMENT_STATUS_LABELS, status), value: status })),
          ]}
        />
        <AdminSelectField
          label="Cách thanh toán"
          value={paymentMethodFilter}
          onChange={(e) => {
            beginRequest();
            setPage(1);
            setPaymentMethodFilter(e.target.value as 'WALLET' | 'SEPAY_DIRECT' | '');
          }}
          options={[
            { label: 'Tất cả', value: '' },
            { label: 'Ví của tôi', value: 'WALLET' },
            { label: 'Chuyển khoản QR', value: 'SEPAY_DIRECT' },
          ]}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={applyFilters} className="h-9 w-full">
            Áp dụng
          </Button>
        </div>
      </section>

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : orders.length === 0 ? (
        <AdminEmpty title="Chưa có đơn hàng" />
      ) : (
        <>
          {/* Mobile card list */}
          <div className="flex flex-col gap-3 md:hidden">
            {orders.map((order) => (
              <article
                key={order.id}
                className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-[#0B1020] p-4 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono font-bold text-sky-300">#{order.orderNumber}</span>
                    <ShortId value={order.id} className="text-[11px] text-[#7F8BA5]" />
                  </div>
                  <PaymentMethodBadge method={inferPaymentMethod(order)} compact />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={orderStatusTone(order.status)} label={labelOf(ORDER_STATUS_LABELS, order.status)} />
                  <StatusBadge
                    tone={orderStatusTone(order.paymentStatus)}
                    label={labelOf(ORDER_PAYMENT_STATUS_LABELS, order.paymentStatus)}
                  />
                </div>
                {order.email && <div className="truncate text-[#CBD5E1]">{order.email}</div>}
                <div className="flex justify-between text-[#CBD5E1]">
                  <span>
                    Tổng: <strong className="font-mono">{formatCurrency(order.totalAmount)}</strong>
                  </span>
                  <span>
                    Đã trả khách:{' '}
                    <strong className="font-mono text-amber-300">
                      {formatCurrency(order.refundedAmount)}
                    </strong>
                  </span>
                </div>
                <div className="text-[#7F8BA5]">{formatDateTime(order.placedAt)}</div>
                <div className="flex gap-2 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void openOrder(order)}
                    className="min-h-11 flex-1"
                  >
                    Xem &amp; Dòng tiền
                  </Button>
                  {order.paymentStatus === 'PAID' && (
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => setRefunding(order)}
                      className="min-h-11 flex-1"
                    >
                      Ghi nhận chuyển tiền
                    </Button>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border border-white/10 md:block">
            <table className="w-full min-w-[960px] text-left text-[13px]">
              <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Mã đơn / ID</th>
                  <th className="px-4 py-3 font-semibold">Khách</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Thanh toán</th>
                  <th className="px-4 py-3 font-semibold">Cách thanh toán</th>
                  <th className="px-4 py-3 text-right font-semibold">Tổng</th>
                  <th className="px-4 py-3 text-right font-semibold">Đã trả khách</th>
                  <th className="px-4 py-3 font-semibold">Thời gian</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[12px] text-[#DCE4F8]">{order.orderNumber}</div>
                      <div className="text-[11px] text-[#566079]">
                        <ShortId value={order.id} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">
                      <div>{order.email || '-'}</div>
                      <div className="text-[11px] text-[#566079]">
                        <ShortId value={order.accountId} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={orderStatusTone(order.status)} label={labelOf(ORDER_STATUS_LABELS, order.status)} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={orderStatusTone(order.paymentStatus)}
                        label={labelOf(ORDER_PAYMENT_STATUS_LABELS, order.paymentStatus)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <PaymentMethodBadge method={inferPaymentMethod(order)} compact />
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#94A3B8]">
                      {formatCurrency(order.refundedAmount)}
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(order.placedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => void openOrder(order)}
                          className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                        >
                          Xem
                        </button>
                        {order.paymentStatus === 'PAID' && (
                          <button
                            type="button"
                            onClick={() => setRefunding(order)}
                            className="text-[12px] font-bold text-amber-300 hover:underline cursor-pointer"
                          >
                            Ghi nhận chuyển tiền
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={changePage} />

      <AdminModal
        open={selected !== null}
        title="Chi tiết đơn hàng"
        onClose={() => {
          setSelected(null);
          setDetailError(null);
          setStatusError(null);
        }}
      >
        {selected && (
          <div className="flex flex-col gap-5">
            {detailError && (
              <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-[13px] font-semibold text-[#FF5C5C]">
                {detailError}
              </p>
            )}

            <AdminDetailGrid
              items={[
                { label: 'ID', value: <ShortId value={selected.id} /> },
                { label: 'Mã đơn', value: selected.orderNumber },
                { label: 'ID tài khoản', value: <ShortId value={selected.accountId} /> },
                { label: 'Email', value: selected.email },
                { label: 'Mã thanh toán', value: selected.paymentCode },
                { label: 'Cách thanh toán', value: inferPaymentMethod(selected) === 'QR' ? 'Chuyển khoản QR' : 'Ví của tôi' },
                { label: 'Trạng thái đơn', value: labelOf(ORDER_STATUS_LABELS, selected.status) },
                { label: 'Trạng thái thanh toán', value: labelOf(ORDER_PAYMENT_STATUS_LABELS, selected.paymentStatus) },
                { label: 'Thanh toán lúc', value: selected.paidAt ? formatDateTime(selected.paidAt) : null },
                { label: 'Giao hàng lúc', value: selected.deliveredAt ? formatDateTime(selected.deliveredAt) : null },
                { label: 'Tạm tính', value: formatCurrency(selected.subtotal) },
                { label: 'Giảm giá', value: formatCurrency(selected.discountAmount) },
                { label: 'Tổng', value: formatCurrency(selected.totalAmount) },
                { label: 'Thời gian đặt', value: formatDateTime(selected.placedAt) },
              ]}
            />

            {/* Khối Dòng tiền (Phần D) */}
            <section className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#07080D] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[14px] font-bold text-white">Dòng tiền</h3>
                {selected.paymentStatus === 'PAID' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRefunding(selected)}
                    className="min-h-10"
                  >
                    Ghi nhận đã chuyển tiền
                  </Button>
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex-1 rounded-xl border border-white/10 bg-[#0B1020] p-3">
                  <div className="text-[11px] uppercase text-[#94A3B8]">Đã thu</div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums text-sky-300">
                    {formatCurrency(
                      selected.paymentStatus === 'PAID' || selected.paymentStatus === 'REFUNDED'
                        ? selected.totalAmount
                        : 0,
                    )}
                  </div>
                </div>
                <div className="flex-1 rounded-xl border border-white/10 bg-[#0B1020] p-3">
                  <div className="text-[11px] uppercase text-[#94A3B8]">Đã trả khách</div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums text-amber-300">
                    {formatCurrency(selected.refundedAmount)}
                  </div>
                </div>
                <div className="flex-1 rounded-xl border border-white/10 bg-[#0B1020] p-3">
                  <div className="text-[11px] uppercase text-[#94A3B8]">Còn lại</div>
                  <div className="mt-1 font-mono text-lg font-extrabold tabular-nums text-emerald-300">
                    {formatCurrency(
                      Math.max(
                        0,
                        (selected.paymentStatus === 'PAID' || selected.paymentStatus === 'REFUNDED'
                          ? Number(selected.totalAmount)
                          : 0) - Number(selected.refundedAmount || 0),
                      ),
                    )}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#7F8BA5]">
                Lịch sử từng lần chuyển khoản chi tiết (GET /admin/orders/:id/cashflow) đang chờ backend bổ sung (B4).
              </p>
            </section>

            <section className="rounded-xl border border-white/10 bg-[#07080D] p-4">
              <h3 className="text-[14px] font-bold text-white">Cập nhật trạng thái</h3>
              {statusError && (
                <p role="alert" className="mt-2 text-[13px] font-semibold text-[#FF5C5C]">
                  {statusError}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-end gap-3">
                <AdminSelectField
                  label="Trạng thái tiếp theo"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  options={ORDER_STATUSES.map((status) => ({ label: labelOf(ORDER_STATUS_LABELS, status), value: status }))}
                  className="min-w-56"
                />
                <Button size="sm" onClick={() => void updateStatus()} disabled={statusLoading} className="min-h-11">
                  {statusLoading ? 'Đang cập nhật...' : 'Cập nhật'}
                </Button>
              </div>
            </section>

            <section className="rounded-xl border border-white/10 bg-[#07080D] p-4">
              <h3 className="text-[14px] font-bold text-white">Sản phẩm</h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-[12px]">
                  <thead className="text-[10px] uppercase text-[#566079]">
                    <tr>
                      <th className="px-3 py-2">Sản phẩm</th>
                      <th className="px-3 py-2">SKU</th>
                      <th className="px-3 py-2 text-right">SL</th>
                      <th className="px-3 py-2 text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {selected.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2 text-[#DCE4F8]">
                          {item.productName}
                          {item.variantName ? ` / ${item.variantName}` : ''}
                        </td>
                        <td className="px-3 py-2 font-mono text-[#94A3B8]">{item.sku || '—'}</td>
                        <td className="px-3 py-2 text-right text-[#94A3B8]">{item.quantity}</td>
                        <td className="px-3 py-2 text-right font-mono text-[#DCE4F8]">
                          {formatCurrency(item.totalAmount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </AdminModal>

      <AdminModal
        open={refunding !== null}
        title="Ghi nhận đã chuyển tiền"
        description={`Tự chuyển khoản ngân hàng cho khách trước khi ghi nhận cho đơn ${refunding?.orderNumber}. Hệ thống KHÔNG tự chuyển tiền và KHÔNG cộng tiền vào ví khách.`}
        onClose={closeRefund}
        footer={
          <>
            <Button variant="secondary" onClick={closeRefund} disabled={refundLoading}>
              Hủy
            </Button>
            <Button onClick={confirmRefund} disabled={refundLoading || !refundReady}>
              {refundLoading ? 'Đang xử lý...' : 'Ghi nhận đã chuyển tiền'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {refundError && (
            <p role="alert" className="text-[13px] leading-6 text-[#FF5C5C]">
              {refundError}
            </p>
          )}
          <AdminField
            label="Số tiền đã chuyển (để trống = phần còn lại)"
            value={refundForm.amount}
            onChange={(e) => setRefundForm((form) => ({ ...form, amount: e.target.value }))}
            inputMode="decimal"
          />
          <AdminField
            label="Lý do"
            value={refundForm.reason}
            onChange={(e) => setRefundForm((form) => ({ ...form, reason: e.target.value }))}
            minLength={3}
            maxLength={500}
            required
          />
          <AdminField
            label="Mã giao dịch ngân hàng"
            value={refundForm.bankReference}
            onChange={(e) => setRefundForm((form) => ({ ...form, bankReference: e.target.value }))}
            minLength={3}
            maxLength={100}
            required
          />
        </div>
      </AdminModal>
    </div>
  );
}
