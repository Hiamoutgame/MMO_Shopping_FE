import { useCallback, useEffect, useState } from 'react';
import { generatePath, Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Clock,
  DownloadSimple,
  QrCode,
  WarningCircle,
  WifiSlash,
} from '@phosphor-icons/react';
import { qrCheckoutApi } from '../common/apis/qrCheckoutApi';
import { APP_CONSTANTS } from '../common/const/app';
import { useCartStore } from '../common/stores/useCartStore';
import { readApiError } from '../common/libs/apiError';
import { formatCurrency } from '../common/libs/formatter';
import type { ApiError } from '../common/models/common';
import type {
  DirectCheckoutResult,
  PaymentStatusDto,
  QrOrderState,
} from '../common/models/shopping';
import { Button } from '../components/Button/Button';
import { CopyableField } from '../components/CopyableField/CopyableField';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { StatusBadge, type StatusTone } from '../components/StatusBadge/StatusBadge';
import { useCountdown } from '../hooks/useCountdown';

const POLL_MS = 3500;

function mapPaymentState(dto: PaymentStatusDto): QrOrderState | 'REFUNDED' {
  if (dto.paymentStatus === 'PAID' && dto.orderStatus === 'COMPLETED') {
    return 'SUCCEEDED';
  }
  if (dto.paymentStatus === 'PAID') {
    return 'PREPARING_ACCOUNT';
  }
  if (dto.paymentStatus === 'FAILED' || dto.orderStatus === 'CANCELLED') {
    return 'EXPIRED';
  }
  if (dto.paymentStatus === 'REFUNDED') {
    return 'REFUNDED';
  }
  return 'WAITING_PAYMENT';
}

function saveQrAsPng(qrUrl: string, fileName: string) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 520;
      canvas.height = 520;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 20, 20, 480, 480);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = `${fileName}.png`;
        link.click();
        return;
      }
    } catch {
      // Cross-origin canvas taint fallback: open image in new tab
    }
    window.open(qrUrl, '_blank', 'noopener,noreferrer');
  };
  img.onerror = () => {
    window.open(qrUrl, '_blank', 'noopener,noreferrer');
  };
  img.src = qrUrl;
}

export default function OrderQrPaymentPage() {
  const { orderId = '' } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const [storedQr, setStoredQr] = useState<DirectCheckoutResult | null>(() =>
    qrCheckoutApi.getStoredDirectCheckout(orderId),
  );
  const [statusDto, setStatusDto] = useState<PaymentStatusDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [disconnected, setDisconnected] = useState(false);
  const [reloadAttempt, setReloadAttempt] = useState(0);

  const orderDetailPath = generatePath(APP_CONSTANTS.ROUTES.ORDER_DETAIL, { orderId });

  const mappedState = statusDto ? mapPaymentState(statusDto) : null;
  const expiresAt = storedQr?.expiresAt ?? statusDto?.expiresAt ?? null;
  const countdown = useCountdown(mappedState === 'WAITING_PAYMENT' ? expiresAt : null);

  const syncFromStatus = useCallback(
    (dto: PaymentStatusDto) => {
      const state = mapPaymentState(dto);
      if (state === 'REFUNDED') {
        qrCheckoutApi.removeStoredDirectCheckout(orderId);
        navigate(orderDetailPath, { replace: true });
        return;
      }
      if (state === 'SUCCEEDED' || state === 'EXPIRED') {
        qrCheckoutApi.removeStoredDirectCheckout(orderId);
        setStoredQr(null);
        if (state === 'SUCCEEDED') {
          void useCartStore.getState().load();
        }
      } else {
        setStoredQr(qrCheckoutApi.getStoredDirectCheckout(orderId));
      }
      setStatusDto(dto);
      setDisconnected(false);
      setLoadError(null);
    },
    [navigate, orderDetailPath, orderId],
  );

  const fetchPayment = useCallback(
    async (isInitial = false) => {
      if (!orderId) return;
      try {
        const paymentCode = qrCheckoutApi.getStoredDirectCheckout(orderId)?.paymentCode;
        const dto = await qrCheckoutApi.getPaymentStatus(orderId, paymentCode);
        syncFromStatus(dto);
      } catch (err) {
        const apiErr = err as Partial<ApiError>;
        if (isInitial) {
          setLoadError(readApiError(err, 'Không tìm thấy phiên thanh toán cho đơn hàng này.'));
        } else if (apiErr.status === null || apiErr.errorCode === 'NETWORK_ERROR') {
          setDisconnected(true);
        }
      } finally {
        if (isInitial) setLoading(false);
      }
    },
    [orderId, syncFromStatus],
  );

  useEffect(() => {
    let cancelled = false;
    const paymentCode = qrCheckoutApi.getStoredDirectCheckout(orderId)?.paymentCode;
    qrCheckoutApi
      .getPaymentStatus(orderId, paymentCode)
      .then((dto) => {
        if (cancelled) return;
        syncFromStatus(dto);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(readApiError(err, 'Không tìm thấy phiên thanh toán cho đơn hàng này.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId, reloadAttempt, syncFromStatus]);

  const shouldPoll =
    statusDto !== null &&
    (statusDto.paymentStatus === 'PENDING' ||
      (statusDto.paymentStatus === 'PAID' && statusDto.orderStatus !== 'COMPLETED'));

  useEffect(() => {
    if (!shouldPoll) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void fetchPayment(false);
      }
    }, POLL_MS);

    const onVisibility = () => {
      if (!document.hidden) {
        void fetchPayment(false);
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [shouldPoll, fetchPayment]);

  if (loading) {
    return (
      <PageContainer className="max-w-5xl">
        <div className="galaxy-glass flex flex-col gap-5 rounded-2xl p-6">
          <div className="h-7 w-56 animate-pulse rounded bg-white/10" />
          <div className="flex flex-col gap-5 md:flex-row">
            <div className="h-64 w-64 shrink-0 animate-pulse rounded-2xl bg-white/5" />
            <div className="flex flex-1 flex-col gap-3">
              <div className="h-14 animate-pulse rounded-xl bg-white/5" />
              <div className="h-14 animate-pulse rounded-xl bg-white/5" />
              <div className="h-14 animate-pulse rounded-xl bg-white/5" />
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  if (loadError || !statusDto || mappedState === null || mappedState === 'REFUNDED') {
    return (
      <PageContainer className="max-w-3xl">
        <EmptyState
          icon={<QrCode size={28} weight="duotone" />}
          title="Không tìm thấy mã thanh toán QR"
          description={loadError || 'Phiên thanh toán không tồn tại hoặc đã kết thúc.'}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setLoading(true);
                  setReloadAttempt((n) => n + 1);
                }}
              >
                Thử lại
              </Button>
              <Link to={APP_CONSTANTS.ROUTES.ORDERS}>
                <Button variant="primary">Xem đơn hàng</Button>
              </Link>
            </div>
          }
        />
      </PageContainer>
    );
  }

  if (mappedState === 'WAITING_PAYMENT' && !storedQr) {
    return (
      <PageContainer className="max-w-3xl">
        <EmptyState
          icon={<QrCode size={28} weight="duotone" />}
          title="Không tìm thấy mã QR trên thiết bị này. Vui lòng tạo đơn mới."
          description="Mã QR chuyển khoản chỉ được lưu tạm trên thiết bị đã tạo đơn."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to={APP_CONSTANTS.ROUTES.CART}>
                <Button variant="primary">Tạo đơn mới</Button>
              </Link>
              <Link to={APP_CONSTANTS.ROUTES.ORDERS}>
                <Button variant="secondary">Xem đơn hàng</Button>
              </Link>
            </div>
          }
        />
      </PageContainer>
    );
  }

  const effectiveExpired =
    mappedState === 'EXPIRED' ||
    (mappedState === 'WAITING_PAYMENT' && Boolean(countdown?.isExpired));

  let badgeTone: StatusTone = 'amber';
  let badgeLabel = 'Đang chờ thanh toán';
  let bannerClass = 'border-amber-400/30 bg-amber-500/10 text-amber-100';
  let bannerText = 'Hệ thống đang chờ ngân hàng báo có. Trang tự động cập nhật.';

  if (disconnected && !effectiveExpired && mappedState !== 'SUCCEEDED') {
    badgeTone = 'amber';
    badgeLabel = 'Mất kết nối — Đang tự thử lại';
    bannerClass = 'border-rose-400/35 bg-amber-500/10 text-amber-100';
    bannerText =
      'Mất kết nối tạm thời khi kiểm tra trạng thái. Hệ thống đang tự thử lại, bạn KHÔNG cần chuyển thêm lần nữa.';
  } else if (effectiveExpired) {
    badgeTone = 'red';
    badgeLabel = 'Hết hạn';
    bannerClass = 'border-rose-400/35 bg-rose-500/15 text-rose-100';
    bannerText = 'Mã QR đã hết hạn. KHÔNG chuyển khoản vào mã cũ.';
  } else if (mappedState === 'PREPARING_ACCOUNT') {
    badgeTone = 'amber';
    badgeLabel = 'Đã nhận tiền, đang chuẩn bị tài khoản';
    bannerClass = 'border-sky-400/35 bg-sky-500/15 text-sky-100';
    bannerText = storedQr
      ? `Đã nhận ${formatCurrency(storedQr.totalAmount)}. Hệ thống đang lấy tài khoản từ kho...`
      : 'Đã nhận thanh toán. Hệ thống đang lấy tài khoản từ kho...';
  } else if (mappedState === 'SUCCEEDED') {
    badgeTone = 'green';
    badgeLabel = 'Thành công';
    bannerClass = 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100';
    bannerText = 'Thanh toán thành công! Tài khoản đã sẵn sàng trong chi tiết đơn hàng.';
  }

  const qrDisabled = effectiveExpired;
  const displayOrderNumber = storedQr?.orderNumber ?? orderId.slice(0, 8);

  const qrBlock = storedQr ? (
    <div className="flex flex-col items-center gap-3 md:w-[272px] md:shrink-0">
      <div className="relative flex h-52 w-52 items-center justify-center overflow-hidden rounded-2xl bg-white p-3 sm:h-64 sm:w-64">
        <img
          src={storedQr.qrUrl}
          alt={`Mã QR thanh toán đơn ${displayOrderNumber}`}
          className={`h-full w-full object-contain ${
            mappedState === 'PREPARING_ACCOUNT' ? 'opacity-40' : ''
          }`}
        />
        {effectiveExpired && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050711]/90 p-4 text-center">
            <span className="rounded-full border border-rose-400/50 bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200">
              KHÔNG chuyển khoản vào mã cũ
            </span>
          </div>
        )}
      </div>

      <Button
        type="button"
        variant="secondary"
        disabled={qrDisabled}
        onClick={() => saveQrAsPng(storedQr.qrUrl, `QR-${displayOrderNumber}`)}
        className="min-h-11 w-full"
      >
        <DownloadSimple size={16} weight="bold" aria-hidden="true" />
        <span>Lưu ảnh QR</span>
      </Button>
    </div>
  ) : null;

  const transferInfoBlock = storedQr ? (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 px-4 py-3 text-xs leading-relaxed text-sky-100">
        Chuyển đúng số tiền và đúng nội dung để đơn được xác nhận tự động.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/20 bg-[#060b18]/85 px-4 py-3 text-xs">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7c8eb5]">
            Ngân hàng
          </span>
          <strong className="text-sm text-[#f1f5ff]">{storedQr.bankAccount.bankCode}</strong>
        </div>
        <div className="sm:text-right">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#7c8eb5]">
            Tên chủ tài khoản
          </span>
          <strong className="text-sm text-[#f1f5ff]">{storedQr.bankAccount.accountHolder}</strong>
        </div>
      </div>

      <CopyableField
        label="Số tài khoản"
        value={storedQr.bankAccount.accountNumber}
        disabled={qrDisabled}
      />
      <CopyableField
        label="Số tiền"
        value={formatCurrency(storedQr.totalAmount)}
        highlight
        disabled={qrDisabled}
      />
      <CopyableField
        label="Nội dung chuyển khoản"
        value={storedQr.bankAccount.transferContent}
        highlight
        disabled={qrDisabled}
      />
    </div>
  ) : null;

  return (
    <PageContainer className="flex max-w-5xl flex-col gap-5">
      <Link to={APP_CONSTANTS.ROUTES.CART} className="self-start">
        <Button type="button" variant="ghost" size="sm">
          <ArrowLeft size={14} weight="bold" />
          Quay lại giỏ hàng
        </Button>
      </Link>

      <section className="galaxy-glass flex flex-col gap-5 rounded-2xl p-5 sm:p-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-sky-300/15 pb-4">
          <div>
            <p className="text-xs text-[#7c8eb5]">Thanh toán đơn hàng</p>
            <h1 className="font-mono text-xl font-extrabold text-[#f1f5ff]">
              #{displayOrderNumber}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={badgeTone} label={badgeLabel} />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/20 bg-[#060b18]/80 px-3 py-1 font-mono text-xs font-bold tabular-nums text-sky-300">
              <Clock size={14} weight="bold" aria-hidden="true" />
              {effectiveExpired
                ? '00:00'
                : mappedState === 'SUCCEEDED'
                  ? 'Hoàn tất'
                  : mappedState === 'PREPARING_ACCOUNT'
                    ? 'Đã nhận'
                    : `Còn ${countdown?.text ?? '15:00'}`}
            </span>
          </div>
        </header>

        <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${bannerClass}`}>
          {disconnected ? (
            <WifiSlash size={18} weight="bold" className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : mappedState === 'SUCCEEDED' ? (
            <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : effectiveExpired ? (
            <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          ) : (
            <span
              className="mt-1 h-2 w-2 shrink-0 animate-pulse rounded-full bg-current"
              aria-hidden="true"
            />
          )}
          <div className="flex flex-1 flex-wrap items-center justify-between gap-2">
            <span>{bannerText}</span>
            {disconnected && (
              <button
                type="button"
                onClick={() => void fetchPayment(false)}
                className="font-bold underline cursor-pointer"
              >
                Kiểm tra lại ngay
              </button>
            )}
          </div>
        </div>

        {storedQr && (
          <div className="flex flex-col-reverse gap-6 md:flex-row md:items-start">
            {qrBlock}
            {transferInfoBlock}
          </div>
        )}

        {mappedState === 'SUCCEEDED' && (
          <Button
            type="button"
            size="lg"
            variant="primary"
            onClick={() => navigate(orderDetailPath)}
            className="min-h-12 w-full"
          >
            Xem tài khoản
          </Button>
        )}

        {effectiveExpired && (
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              size="lg"
              variant="primary"
              onClick={() => navigate(APP_CONSTANTS.ROUTES.CART)}
              className="min-h-11 flex-1"
            >
              Tạo đơn mới
            </Button>
            <Link to={APP_CONSTANTS.ROUTES.CONTACT} className="flex-1">
              <Button type="button" size="lg" variant="secondary" className="min-h-11 w-full">
                Liên hệ shop nếu lỡ chuyển
              </Button>
            </Link>
          </div>
        )}

        <footer className="border-t border-sky-300/15 pt-3 text-center text-xs text-[#b4c2e0]">
          Đã chuyển tiền nhưng đơn chưa được xác nhận?{' '}
          <Link to={APP_CONSTANTS.ROUTES.CONTACT} className="font-bold text-sky-300 underline">
            Liên hệ shop
          </Link>
        </footer>
      </section>
    </PageContainer>
  );
}
