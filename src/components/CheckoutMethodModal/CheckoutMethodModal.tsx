import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { QrCode, Wallet, WarningCircle, X } from '@phosphor-icons/react';
import { walletApi } from '../../common/apis/walletApi';
import { APP_CONSTANTS } from '../../common/const/app';
import { formatCurrency } from '../../common/libs/formatter';
import { Button } from '../Button/Button';
import type { OrderPaymentMethod } from '../PaymentMethodBadge/PaymentMethodBadge';

export interface CheckoutMethodModalProps {
  open: boolean;
  totalAmount: number;
  method: OrderPaymentMethod;
  busy: boolean;
  error: string;
  onMethodChange: (method: OrderPaymentMethod) => void;
  onConfirm: () => void;
  onClose: () => void;
}

function CheckoutMethodModalBody({
  totalAmount,
  method,
  busy,
  error,
  onMethodChange,
  onConfirm,
  onClose,
}: Omit<CheckoutMethodModalProps, 'open'>) {
  const [balance, setBalance] = useState<number | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    walletApi
      .getWallet()
      .then((res) => {
        if (!cancelled) {
          setBalance(Number(res.wallet.balance));
          setBalanceError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBalance(null);
          setBalanceError(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setBalanceLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [busy, onClose]);

  const hasKnownBalance = balance !== null && !balanceLoading;
  const walletEnough = hasKnownBalance && balance >= totalAmount;
  const missingAmount = hasKnownBalance ? Math.max(0, totalAmount - balance) : 0;

  const isWalletBlocked =
    method === 'WALLET' && (balanceLoading || (hasKnownBalance && !walletEnough));
  const submitDisabled = busy || isWalletBlocked;
  const submitLabel = busy
    ? 'Đang xử lý...'
    : method === 'WALLET'
      ? 'Thanh toán bằng ví'
      : 'Tạo mã QR';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-method-title"
    >
      <div
        className="fixed inset-0 bg-[#050711]/80 backdrop-blur-sm"
        onClick={() => {
          if (!busy) onClose();
        }}
        aria-hidden="true"
      />

      <section className="galaxy-glass relative z-10 flex w-full max-w-md flex-col gap-4 rounded-2xl p-5 shadow-2xl sm:p-6">
        <header className="flex items-start justify-between gap-3 border-b border-sky-300/15 pb-3.5">
          <div>
            <h2 id="checkout-method-title" className="text-lg font-extrabold text-[#f1f5ff]">
              Chọn cách thanh toán
            </h2>
            <p className="mt-0.5 text-xs text-[#b4c2e0]">
              Tổng thanh toán:{' '}
              <span className="font-mono font-bold tabular-nums text-sky-300">
                {formatCurrency(totalAmount)}
              </span>
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Đóng hộp thoại thanh toán"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#9fb0d4] transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <X size={18} weight="bold" />
          </button>
        </header>

        <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Chọn cách thanh toán">
          <button
            type="button"
            role="radio"
            aria-checked={method === 'WALLET'}
            disabled={busy}
            onClick={() => onMethodChange('WALLET')}
            className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
              method === 'WALLET'
                ? 'border-[#0ea5e9] bg-sky-500/15'
                : 'border-sky-300/20 bg-[#060b18]/85 hover:border-sky-300/40'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                  method === 'WALLET' ? 'border-sky-300' : 'border-[#7c8eb5]'
                }`}
              >
                {method === 'WALLET' && <span className="h-2 w-2 rounded-full bg-sky-300" />}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#f1f5ff]">
                  <Wallet size={15} weight="duotone" className="text-sky-300" aria-hidden="true" />
                  <span>Ví của tôi</span>
                </div>
                {balanceLoading ? (
                  <div className="mt-1 h-3.5 w-28 animate-pulse rounded bg-white/10" />
                ) : balanceError ? (
                  <div className="text-xs text-[#9fb0d4]">Không kiểm tra được số dư</div>
                ) : (
                  <div className="font-mono text-xs tabular-nums text-[#b4c2e0]">
                    Số dư: {formatCurrency(balance ?? 0)}
                  </div>
                )}
              </div>
            </div>

            {!balanceLoading && hasKnownBalance && (
              <span
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  walletEnough
                    ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                    : 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                }`}
              >
                {walletEnough ? 'Đủ số dư' : 'Không đủ'}
              </span>
            )}
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={method === 'QR'}
            disabled={busy}
            onClick={() => onMethodChange('QR')}
            className={`flex min-h-[64px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
              method === 'QR'
                ? 'border-[#0ea5e9] bg-sky-500/15'
                : 'border-sky-300/20 bg-[#060b18]/85 hover:border-sky-300/40'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                  method === 'QR' ? 'border-sky-300' : 'border-[#7c8eb5]'
                }`}
              >
                {method === 'QR' && <span className="h-2 w-2 rounded-full bg-sky-300" />}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-[#f1f5ff]">
                  <QrCode size={15} weight="duotone" className="text-sky-300" aria-hidden="true" />
                  <span>Chuyển khoản QR</span>
                </div>
                <div className="text-xs text-[#b4c2e0]">Quét VietQR, xác nhận tự động</div>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-1 text-[11px] font-bold text-sky-200">
              24/7
            </span>
          </button>
        </div>

        {method === 'WALLET' && hasKnownBalance && !walletEnough && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
            <div className="flex items-center gap-2">
              <WarningCircle size={16} weight="fill" className="shrink-0 text-amber-300" aria-hidden="true" />
              <span>
                Ví còn thiếu{' '}
                <strong className="font-mono tabular-nums text-amber-100">
                  {formatCurrency(missingAmount)}
                </strong>
              </span>
            </div>
            <Link
              to={APP_CONSTANTS.ROUTES.WALLET}
              className="inline-flex min-h-9 items-center rounded-full border border-amber-300/40 bg-amber-400/15 px-3 font-bold text-amber-100 hover:bg-amber-400/25"
            >
              Nạp thêm vào ví
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
          >
            {error}
          </div>
        )}

        <Button
          type="button"
          size="lg"
          variant="primary"
          disabled={submitDisabled}
          onClick={onConfirm}
          className="mt-1 min-h-12 w-full"
        >
          {busy && (
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
              aria-hidden="true"
            />
          )}
          <span>{submitLabel}</span>
        </Button>
      </section>
    </div>
  );
}

/**
 * Popup opened from OrderSummary "Thanh toán" button to pick between
 * Wallet balance and QR Bank Transfer before placing an order.
 */
export function CheckoutMethodModal(props: CheckoutMethodModalProps) {
  if (!props.open) return null;
  return (
    <CheckoutMethodModalBody
      totalAmount={props.totalAmount}
      method={props.method}
      busy={props.busy}
      error={props.error}
      onMethodChange={props.onMethodChange}
      onConfirm={props.onConfirm}
      onClose={props.onClose}
    />
  );
}
