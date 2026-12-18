import { QrCode, Wallet } from '@phosphor-icons/react';
import { cn } from '../../common/libs/cn';

export type OrderPaymentMethod = 'WALLET' | 'QR' | 'SEPAY_DIRECT';

export interface PaymentMethodBadgeProps {
  method: OrderPaymentMethod;
  compact?: boolean;
  className?: string;
}

export function PaymentMethodBadge({
  method,
  compact = false,
  className,
}: PaymentMethodBadgeProps) {
  const isQr = method === 'QR' || method === 'SEPAY_DIRECT';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap',
        isQr
          ? 'border-sky-400/35 bg-sky-500/15 text-sky-200'
          : 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200',
        className
      )}
    >
      {isQr ? (
        <QrCode size={13} weight="bold" aria-hidden="true" />
      ) : (
        <Wallet size={13} weight="bold" aria-hidden="true" />
      )}
      <span>{isQr ? (compact ? 'QR' : 'Chuyển khoản QR') : compact ? 'Ví' : 'Ví của tôi'}</span>
    </span>
  );
}
