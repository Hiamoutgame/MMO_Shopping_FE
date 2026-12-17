import { useEffect, useState } from 'react';
import { generatePath, Link, useParams } from 'react-router-dom';
import { ArrowLeft, Receipt, ShieldWarning } from '@phosphor-icons/react';
import { shoppingApi } from '../common/apis/shoppingApi';
import { APP_CONSTANTS } from '../common/const/app';
import { orderStatusTone } from '../common/libs/adminStatus';
import { readApiError } from '../common/libs/apiError';
import { formatCurrency, formatDateTime } from '../common/libs/formatter';
import { labelOf, ORDER_STATUS_LABELS } from '../common/libs/labels';
import type { PaginatedResponse } from '../common/models/common';
import type { OrderDto, OrderItemDto } from '../common/models/shopping';
import { Button } from '../components/Button/Button';
import { EmptyState } from '../components/EmptyState/EmptyState';
import {
  OrderAccountCard,
  type AccountCredential,
} from '../components/OrderAccountCard/OrderAccountCard';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { Pagination } from '../components/Pagination/Pagination';
import { PaymentMethodBadge } from '../components/PaymentMethodBadge/PaymentMethodBadge';
import { StatusBadge } from '../components/StatusBadge/StatusBadge';

const PAGE_SIZE = 10;

type Loaded<T> = { key: string; data?: T; error?: string };

function extractCredential(payload: unknown, fallbackIndex: number): AccountCredential {
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const username = String(obj.username ?? obj.user ?? obj.email ?? obj.login ?? `tai_khoan_${fallbackIndex + 1}`);
    const password = String(obj.password ?? obj.pass ?? obj.pwd ?? obj.token ?? obj.accessToken ?? '');
    const twoFactor = String(
      obj.twoFactorSecret ?? obj.twoFactor ?? obj.twoFA ?? obj['2fa'] ?? obj.secret ?? '',
    );
    return { username, password, twoFactor };
  }
  return { username: String(payload ?? ''), password: '', twoFactor: '' };
}

function useOrderData<T>(key: string, fetcher: () => Promise<T>) {
  const [result, setResult] = useState<Loaded<T> | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    fetcher()
      .then((data) => !cancelled && setResult({ key, data }))
      .catch(
        (error: unknown) =>
          !cancelled && setResult({ key, error: readApiError(error, 'Không thể tải đơn hàng.') }),
      );
    return () => {
      cancelled = true;
    };
    // key mô tả đủ đầu vào của fetcher.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    retry: () => {
      setResult(null);
      setAttempt((value) => value + 1);
    },
  };
}

function OrderError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-sm text-rose-300" role="alert">
        {message}
      </p>
      <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
        Thử lại
      </Button>
    </div>
  );
}

function OrderItemAccounts({ orderId, item }: { orderId: string; item: OrderItemDto }) {
  const payloads = item.deliveryPayload && item.deliveryPayload.length > 0 ? item.deliveryPayload : [];

  if (payloads.length === 0) {
    return (
      <div className="galaxy-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
        <div>
          <p className="font-bold text-[#f1f5ff]">{item.productName}</p>
          <p className="text-sm text-[#9fb0d4]">
            {item.variantName ? `${item.variantName} · ` : ''}Chưa có thông tin bàn giao
          </p>
        </div>
        <span className="font-mono font-bold tabular-nums text-sky-300">
          {formatCurrency(item.totalAmount)}
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {payloads.map((payload, idx) => (
        <OrderAccountCard
          key={`${item.id}-${idx}`}
          orderId={orderId}
          orderItemId={item.id}
          index={idx}
          productName={item.productName}
          variantName={item.variantName ?? 'Tài khoản TikTok'}
          warrantyExpiresAt={item.warrantyExpiresAt}
          credential={extractCredential(payload, idx)}
        />
      ))}
    </div>
  );
}

function OrderDetail({ orderId }: { orderId: string }) {
  const { data, error, retry } = useOrderData(orderId, () => shoppingApi.getOrder(orderId));
  const order = data?.order;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={APP_CONSTANTS.ROUTES.ORDERS}>
          <Button type="button" variant="ghost" size="sm">
            <ArrowLeft size={14} weight="bold" />
            Tất cả đơn hàng
          </Button>
        </Link>
        <Link to={APP_CONSTANTS.ROUTES.WARRANTIES}>
          <Button type="button" variant="secondary" size="sm" className="min-h-11">
            <ShieldWarning size={15} weight="duotone" className="text-amber-300" />
            Khiếu nại của tôi
          </Button>
        </Link>
      </div>

      {error ? (
        <OrderError message={error} onRetry={retry} />
      ) : !order ? (
        <div className="galaxy-glass flex flex-col gap-3 rounded-2xl p-6">
          <div className="h-6 w-48 animate-pulse rounded bg-white/10" />
          <div className="h-24 animate-pulse rounded-xl bg-white/5" />
        </div>
      ) : (
        <>
          <header className="galaxy-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
            <div>
              <p className="text-xs text-[#7c8eb5]">Chi tiết đơn hàng</p>
              <h1 className="font-mono text-2xl font-extrabold text-[#f1f5ff] sm:text-3xl">
                #{order.orderNumber}
              </h1>
              <p className="mt-1 text-xs text-[#9fb0d4]">{formatDateTime(order.placedAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge tone={orderStatusTone(order.status)} label={labelOf(ORDER_STATUS_LABELS, order.status)} />
              <PaymentMethodBadge method={order.paymentMethod ?? 'WALLET'} />
              <span className="font-mono text-lg font-extrabold tabular-nums text-sky-300">
                {formatCurrency(order.totalAmount)}
              </span>
            </div>
          </header>

          {order.status === 'PENDING' &&
            (order.paymentMethod === 'QR' || order.paymentMethod === 'SEPAY_DIRECT') && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-5 py-4 text-sm text-amber-100">
              <span>Đơn hàng đang chờ thanh toán qua QR.</span>
              <Link to={generatePath(APP_CONSTANTS.ROUTES.ORDER_PAYMENT, { orderId: order.id })}>
                <Button type="button" variant="primary" size="sm" className="min-h-11">
                  Mở mã QR thanh toán
                </Button>
              </Link>
            </div>
          )}

          <div className="flex flex-col gap-4">
            {order.items.map((item) => (
              <OrderItemAccounts key={item.id} orderId={order.id} item={item} />
            ))}
          </div>

          <dl className="galaxy-glass ml-auto grid w-full max-w-sm gap-2 rounded-2xl p-5 text-sm">
            {Number(order.discountAmount) > 0 && (
              <div className="flex justify-between text-[#b4c2e0]">
                <dt>Giảm giá</dt>
                <dd className="font-mono tabular-nums">-{formatCurrency(order.discountAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between font-bold text-[#f1f5ff]">
              <dt>Tổng thanh toán</dt>
              <dd className="font-mono tabular-nums text-sky-300">{formatCurrency(order.totalAmount)}</dd>
            </div>
          </dl>
        </>
      )}
    </>
  );
}

function OrderRows({ orders }: { orders: PaginatedResponse<OrderDto> }) {
  return (
    <ul className="flex flex-col gap-3">
      {orders.items.map((order) => (
        <li key={order.id}>
          <Link
            to={generatePath(APP_CONSTANTS.ROUTES.ORDER_DETAIL, { orderId: order.id })}
            className="galaxy-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 transition-[border-color] duration-150 hover:border-sky-300/35"
          >
            <div className="min-w-0">
              <p className="font-mono text-sm font-bold text-[#f1f5ff]">#{order.orderNumber}</p>
              <p className="truncate text-sm text-[#b4c2e0]">
                {order.items.map((item) => item.productName).join(', ')}
              </p>
              <p className="text-xs text-[#9fb0d4]">{formatDateTime(order.placedAt)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PaymentMethodBadge method={order.paymentMethod ?? 'WALLET'} compact />
              <StatusBadge
                tone={orderStatusTone(order.status)}
                label={labelOf(ORDER_STATUS_LABELS, order.status)}
              />
              <span className="font-mono font-bold tabular-nums text-sky-300">
                {formatCurrency(order.totalAmount)}
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function OrderList() {
  const [page, setPage] = useState(1);
  const { data, error, retry } = useOrderData(`page-${page}`, () =>
    shoppingApi.listOrders({ page, pageSize: PAGE_SIZE }),
  );

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-4xl">
          Đơn hàng của tôi
        </h1>
        <Link to={APP_CONSTANTS.ROUTES.WARRANTIES}>
          <Button type="button" variant="secondary" size="sm" className="min-h-11">
            <ShieldWarning size={15} weight="duotone" className="text-amber-300" />
            Khiếu nại / Bảo hành
          </Button>
        </Link>
      </div>
      {error ? (
        <OrderError message={error} onRetry={retry} />
      ) : !data ? (
        <p className="text-sm text-[#b4c2e0]">Đang tải đơn hàng...</p>
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={<Receipt size={26} weight="duotone" />}
          title="Bạn chưa có đơn hàng"
          description="Đơn đã thanh toán và thông tin tài khoản bàn giao sẽ nằm ở đây."
          action={
            <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
              <Button type="button" size="lg" variant="primary">
                Khám phá sàn kênh
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <OrderRows orders={data} />
          <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />
        </>
      )}
    </>
  );
}

export default function OrdersPage() {
  const { orderId } = useParams<{ orderId: string }>();
  return (
    <PageContainer className="flex flex-col gap-6">
      {orderId ? <OrderDetail orderId={orderId} /> : <OrderList />}
    </PageContainer>
  );
}
