import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CaretDown, CaretUp, ShieldWarning, WarningCircle } from '@phosphor-icons/react';
import { shoppingApi } from '../common/apis/shoppingApi';
import { warrantyApi } from '../common/apis/warrantyApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { formatDate, formatDateTime } from '../common/libs/formatter';
import type { OrderDto } from '../common/models/shopping';
import {
  WARRANTY_REASON_LABELS,
  type WarrantyReason,
} from '../common/models/warranty';
import { Button } from '../components/Button/Button';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { StatusBadge } from '../components/StatusBadge/StatusBadge';

interface SelectableAccountOption {
  orderId: string;
  orderNumber: string;
  orderItemId: string;
  productName: string;
  variantName: string;
  accountUsername: string;
  unitPrice: string;
  paymentMethod: 'WALLET' | 'QR';
  warrantyExpiresAt: string | null;
}

function extractAccountsFromOrder(order: OrderDto): SelectableAccountOption[] {
  const options: SelectableAccountOption[] = [];
  order.items.forEach((item) => {
    const payloads =
      item.deliveryPayload && item.deliveryPayload.length > 0 ? item.deliveryPayload : [null];
    payloads.forEach((payload, idx) => {
      let username = `${item.productName} #${idx + 1}`;
      if (payload && typeof payload === 'object') {
        const obj = payload as Record<string, unknown>;
        username = String(obj.username ?? obj.user ?? obj.email ?? username);
      }
      options.push({
        orderId: order.id,
        orderNumber: order.orderNumber,
        orderItemId: item.id,
        productName: item.productName,
        variantName: item.variantName ?? 'Tài khoản TikTok',
        accountUsername: username,
        unitPrice: String(item.unitPrice || item.totalAmount),
        paymentMethod: order.paymentMethod === 'SEPAY_DIRECT' ? 'QR' : (order.paymentMethod ?? 'WALLET'),
        warrantyExpiresAt: item.warrantyExpiresAt,
      });
    });
  });
  return options;
}

const REASON_OPTIONS: WarrantyReason[] = ['CANNOT_LOGIN', 'LOCKED', 'WRONG_INFO', 'OTHER'];

export default function WarrantyCreatePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paramOrderId = searchParams.get('orderId') ?? '';
  const paramItemId = searchParams.get('itemId') ?? '';
  const paramUser = searchParams.get('user') ?? '';

  const [mountTime] = useState(() => Date.now());
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  const [selectedOrderId, setSelectedOrderId] = useState(paramOrderId);
  const [expandedOrder, setExpandedOrder] = useState(!paramOrderId);
  const [selectedOption, setSelectedOption] = useState<SelectableAccountOption | null>(null);

  const [reason, setReason] = useState<WarrantyReason>('CANNOT_LOGIN');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    shoppingApi
      .listOrders({ page: 1, pageSize: 50 })
      .then((res) => {
        if (cancelled) return;
        const sorted = [...res.items].sort(
          (a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime()
        );
        setOrders(sorted);
        setLoadError(null);

        if (sorted.length > 0) {
          const targetOrder = sorted.find((o) => o.id === paramOrderId) ?? sorted[0];
          setSelectedOrderId(targetOrder.id);
          const accounts = extractAccountsFromOrder(targetOrder);
          const matched =
            accounts.find(
              (acc) =>
                acc.orderItemId === paramItemId &&
                (!paramUser || acc.accountUsername === paramUser)
            ) ??
            accounts.find((acc) => acc.orderItemId === paramItemId) ??
            accounts[0] ??
            null;
          setSelectedOption(matched);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(readApiError(err, 'Không thể tải lịch sử đơn hàng.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingOrders(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadCount, paramOrderId, paramItemId, paramUser]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? orders[0] ?? null,
    [orders, selectedOrderId]
  );

  const activeOrderAccounts = useMemo(
    () => (activeOrder ? extractAccountsFromOrder(activeOrder) : []),
    [activeOrder]
  );

  const isWarrantyExpired = Boolean(
    selectedOption?.warrantyExpiresAt &&
      new Date(selectedOption.warrantyExpiresAt).getTime() <= mountTime
  );

  const canSubmit =
    Boolean(selectedOption) &&
    !isWarrantyExpired &&
    description.trim().length > 0 &&
    !submitting;

  const handleOrderChange = (nextOrderId: string) => {
    setSelectedOrderId(nextOrderId);
    const nextOrder = orders.find((o) => o.id === nextOrderId);
    if (nextOrder) {
      const list = extractAccountsFromOrder(nextOrder);
      setSelectedOption(list[0] ?? null);
    } else {
      setSelectedOption(null);
    }
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedOption || isWarrantyExpired) return;
    if (!description.trim()) {
      setFormError('Vui lòng nhập mô tả chi tiết tình trạng tài khoản.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const { warrantyClaim } = await warrantyApi.createClaim({
        orderItemId: selectedOption.orderItemId,
        reason: `[${WARRANTY_REASON_LABELS[reason]}] ${description.trim()}`,
      });
      navigate(`${APP_CONSTANTS.ROUTES.WARRANTIES}/${warrantyClaim.id}`);
    } catch (err) {
      setFormError(readApiError(err, 'Không thể gửi khiếu nại. Vui lòng thử lại.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer className="flex max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={APP_CONSTANTS.ROUTES.WARRANTIES}>
          <Button type="button" variant="ghost" size="sm">
            <ArrowLeft size={14} weight="bold" />
            Danh sách khiếu nại
          </Button>
        </Link>
        <Link to={APP_CONSTANTS.ROUTES.ORDERS}>
          <Button type="button" variant="secondary" size="sm" className="min-h-11">
            Xem đơn hàng
          </Button>
        </Link>
      </div>

      {loadingOrders ? (
        <div className="galaxy-glass flex flex-col gap-4 rounded-2xl p-6">
          <div className="h-7 w-52 animate-pulse rounded bg-white/10" />
          <div className="h-11 animate-pulse rounded-xl bg-white/5" />
          <div className="h-28 animate-pulse rounded-xl bg-white/5" />
        </div>
      ) : loadError ? (
        <EmptyState
          icon={<WarningCircle size={28} weight="duotone" className="text-rose-300" />}
          title="Không tải được lịch sử đơn hàng"
          description={loadError}
          action={
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setLoadingOrders(true);
                setLoadError(null);
                setReloadCount((n) => n + 1);
              }}
            >
              Thử lại
            </Button>
          }
        />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShieldWarning size={28} weight="duotone" />}
          title="Bạn chưa có đơn hàng nào"
          description="Chỉ các đơn hàng đã mua mới có thể gửi yêu cầu khiếu nại / bảo hành."
          action={
            <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
              <Button type="button" variant="primary">
                Khám phá sàn kênh
              </Button>
            </Link>
          }
        />
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="galaxy-glass flex min-w-0 flex-col gap-5 rounded-2xl p-4 sm:p-7"
        >
          <header className="flex flex-col gap-2 border-b border-sky-300/15 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-lg font-extrabold text-[#f1f5ff] sm:text-xl">
              Gửi khiếu nại / Bảo hành
            </h1>
            {selectedOption && (
              <StatusBadge
                tone={isWarrantyExpired ? 'red' : 'green'}
                label={
                  !selectedOption.warrantyExpiresAt
                    ? 'Theo chính sách shop'
                    : isWarrantyExpired
                      ? `Hết hạn (${formatDate(selectedOption.warrantyExpiresAt)})`
                      : `Còn hạn đến ${formatDate(selectedOption.warrantyExpiresAt)}`
                }
              />
            )}
          </header>

          <div className="flex min-w-0 flex-col gap-3">
            <label
              htmlFor="warranty-order-select"
              className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]"
            >
              Chọn mã đơn hàng từ lịch sử
            </label>

            <div className="flex min-w-0 flex-col gap-2.5 sm:flex-row sm:items-center">
              <select
                id="warranty-order-select"
                value={selectedOrderId}
                disabled={submitting}
                onChange={(event) => handleOrderChange(event.target.value)}
                className="h-11 w-full min-w-0 flex-1 rounded-xl border border-sky-300/20 bg-[#060b18]/85 px-3.5 font-mono text-xs text-[#f1f5ff] outline-none focus:border-sky-400 sm:text-sm"
              >
                {orders.map((order) => (
                  <option key={order.id} value={order.id} className="bg-[#0b1224] text-[#f1f5ff]">
                    #{order.orderNumber} · {formatDateTime(order.placedAt)} ({order.items.length} mục)
                  </option>
                ))}
              </select>

              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => setExpandedOrder((prev) => !prev)}
                className="min-h-11 w-full shrink-0 sm:w-auto"
              >
                <span>{expandedOrder ? 'Thu gọn chi tiết đơn' : 'Mở rộng chi tiết đơn'}</span>
                {expandedOrder ? (
                  <CaretUp size={14} weight="bold" />
                ) : (
                  <CaretDown size={14} weight="bold" />
                )}
              </Button>
            </div>

            {expandedOrder && (
              <div className="flex min-w-0 flex-col gap-2.5 rounded-xl border border-sky-300/20 bg-[#060b18]/85 p-3">
                <p className="text-xs font-bold text-[#9fb0d4]">
                  Chọn tài khoản trong đơn #{activeOrder?.orderNumber}:
                </p>
                {activeOrderAccounts.map((opt) => {
                  const picked =
                    selectedOption?.orderItemId === opt.orderItemId &&
                    selectedOption?.accountUsername === opt.accountUsername;
                  const optExpired = Boolean(
                    opt.warrantyExpiresAt && new Date(opt.warrantyExpiresAt).getTime() <= mountTime
                  );

                  return (
                    <div
                      key={`${opt.orderItemId}-${opt.accountUsername}`}
                      className={`flex min-w-0 flex-col gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                        picked
                          ? 'border-[#0ea5e9] bg-sky-500/10'
                          : 'border-sky-300/15 bg-[#0b1224]/70'
                      }`}
                    >
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="break-words text-xs font-bold text-[#f1f5ff]">
                          {opt.productName} ({opt.variantName})
                        </span>
                        <span className="break-all font-mono text-xs text-sky-300">
                          {opt.accountUsername}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            optExpired ? 'text-rose-300' : 'text-emerald-300'
                          }`}
                        >
                          {opt.warrantyExpiresAt
                            ? optExpired
                              ? `Hết hạn (${formatDate(opt.warrantyExpiresAt)})`
                              : `Còn hạn đến ${formatDate(opt.warrantyExpiresAt)}`
                            : 'Theo chính sách shop'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOption(opt);
                          setExpandedOrder(false);
                        }}
                        className={`min-h-11 w-full shrink-0 rounded-full px-4 text-xs font-bold cursor-pointer sm:w-auto ${
                          picked
                            ? 'bg-sky-500 text-slate-950'
                            : 'border border-sky-300/30 text-sky-200 hover:bg-sky-500/15'
                        }`}
                      >
                        {picked ? 'Đang chọn' : 'Chèn vào ô'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedOption && (
              <div className="flex min-w-0 flex-col gap-1 rounded-xl border border-sky-400/30 bg-[#060b18]/90 p-3.5 text-xs">
                <span className="text-[#7c8eb5]">
                  Đối tượng đã chọn từ đơn{' '}
                  <strong className="font-mono text-[#f1f5ff]">
                    #{selectedOption.orderNumber}
                  </strong>
                </span>
                <span className="break-words text-sm font-bold text-[#f1f5ff]">
                  {selectedOption.productName} ·{' '}
                  <span className="font-mono text-sky-300">{selectedOption.accountUsername}</span>
                </span>
              </div>
            )}
          </div>

          {isWarrantyExpired && selectedOption?.warrantyExpiresAt && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-200"
            >
              Tài khoản này đã hết hạn bảo hành vào ngày{' '}
              <strong>{formatDate(selectedOption.warrantyExpiresAt)}</strong> nên nút gửi bị khóa.
              Nếu cần hỗ trợ thêm, vui lòng{' '}
              <Link to={APP_CONSTANTS.ROUTES.CONTACT} className="font-bold underline">
                liên hệ shop
              </Link>
              .
            </div>
          )}

          <div className="flex min-w-0 flex-col gap-2">
            <label
              htmlFor="warranty-reason-select"
              className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]"
            >
              Lý do khiếu nại
            </label>
            <select
              id="warranty-reason-select"
              value={reason}
              disabled={submitting}
              onChange={(event) => setReason(event.target.value as WarrantyReason)}
              className="h-11 w-full min-w-0 rounded-xl border border-sky-300/20 bg-[#060b18]/85 px-3.5 text-sm text-[#f1f5ff] outline-none focus:border-sky-400"
            >
              {REASON_OPTIONS.map((key) => (
                <option key={key} value={key} className="bg-[#0b1224] text-[#f1f5ff]">
                  {WARRANTY_REASON_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-0 flex-col gap-2">
            <label
              htmlFor="warranty-description"
              className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]"
            >
              Mô tả chi tiết (bắt buộc)
            </label>
            <textarea
              id="warranty-description"
              rows={4}
              value={description}
              disabled={submitting}
              onChange={(event) => {
                setDescription(event.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Mô tả rõ tình trạng gặp phải và thời điểm xảy ra lỗi..."
              className="w-full min-w-0 resize-none rounded-xl border border-sky-300/20 bg-[#060b18]/85 p-3.5 text-sm text-[#f1f5ff] outline-none placeholder:text-[#7c8eb5] focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
            />
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              Lưu ý bảo mật: Tuyệt đối <strong>KHÔNG</strong> ghi mật khẩu vào phần mô tả.
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-semibold text-rose-300">
              {formError}
            </p>
          )}

          <Button
            type="submit"
            size="lg"
            variant="primary"
            disabled={!canSubmit}
            className="min-h-12 w-full"
          >
            {submitting ? 'Đang xử lý...' : 'Gửi khiếu nại'}
          </Button>
        </form>
      )}
    </PageContainer>
  );
}
