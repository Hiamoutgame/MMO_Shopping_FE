import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, Eye, EyeSlash, ShieldWarning } from '@phosphor-icons/react';
import { APP_CONSTANTS } from '../../common/const/app';
import { formatDate } from '../../common/libs/formatter';
import { StatusBadge } from '../StatusBadge/StatusBadge';

export interface AccountCredential {
  username: string;
  password: string;
  twoFactor: string;
}

export interface OrderAccountCardProps {
  orderId: string;
  orderItemId: string;
  index: number;
  productName: string;
  variantName: string;
  warrantyExpiresAt: string | null;
  credential: AccountCredential;
}

function CredentialRow({
  label,
  value,
  secret = false,
  emptyLabel = 'Không có',
}: {
  label: string;
  value: string;
  secret?: boolean;
  emptyLabel?: string;
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const hasValue = Boolean(value);

  const handleCopy = async () => {
    if (!hasValue) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-1 flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-300/20 bg-[#060b18]/85 px-3.5 py-2.5 min-w-0">
      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-[#7c8eb5]">
          {label}
        </span>
        <span className="block truncate font-mono text-sm font-bold text-[#f1f5ff]">
          {!hasValue
            ? emptyLabel
            : secret && !revealed
              ? '••••••••••••'
              : value}
        </span>
      </div>

      {hasValue && (
        <div className="flex shrink-0 items-center gap-1.5">
          {secret && (
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? `Ẩn ${label}` : `Hiện ${label}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-sky-300/25 bg-[#0c142b]/85 px-3 text-xs font-semibold text-[#e2ecff] hover:border-sky-300/50 cursor-pointer"
            >
              {revealed ? <EyeSlash size={14} weight="bold" /> : <Eye size={14} weight="bold" />}
              <span>{revealed ? 'Ẩn' : 'Hiện'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={`Sao chép ${label}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-full border border-sky-300/25 bg-[#0c142b]/85 px-3 text-xs font-semibold text-sky-200 hover:border-sky-300/50 cursor-pointer"
          >
            {copied ? (
              <>
                <Check size={14} weight="bold" className="text-emerald-300" />
                <span className="text-emerald-200">Đã chép</span>
              </>
            ) : (
              <>
                <Copy size={14} weight="regular" />
                <span>Sao chép</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Displays one delivered TikTok account (User, masked Password, masked 2FA,
 * warranty expiry badge, and per-account Warranty Claim button).
 */
export function OrderAccountCard({
  orderId,
  orderItemId,
  index,
  productName,
  variantName,
  warrantyExpiresAt,
  credential,
}: OrderAccountCardProps) {
  const [mountTime] = useState(() => Date.now());
  const isExpired = warrantyExpiresAt ? new Date(warrantyExpiresAt).getTime() <= mountTime : false;
  const warrantyLabel = !warrantyExpiresAt
    ? 'Theo chính sách shop'
    : isExpired
      ? `Hết hạn (${formatDate(warrantyExpiresAt)})`
      : `Bảo hành đến ${formatDate(warrantyExpiresAt)}`;

  const claimHref = `${APP_CONSTANTS.ROUTES.WARRANTY_NEW}?orderId=${encodeURIComponent(
    orderId
  )}&itemId=${encodeURIComponent(orderItemId)}&user=${encodeURIComponent(credential.username)}`;

  return (
    <article className="galaxy-glass flex flex-col gap-4 rounded-2xl p-5">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-300/15 pb-3">
        <div className="min-w-0">
          <span className="font-mono text-[11px] font-bold uppercase text-sky-300">
            Tài khoản #{index + 1} · {variantName}
          </span>
          <h3 className="text-base font-bold text-[#f1f5ff]">{productName}</h3>
        </div>
        <StatusBadge tone={isExpired ? 'gray' : 'green'} label={warrantyLabel} />
      </header>

      <div className="flex flex-col gap-3 lg:flex-row">
        <CredentialRow label="Tài khoản" value={credential.username} />
        <CredentialRow label="Mật khẩu" value={credential.password} secret />
        <CredentialRow label="2FA" value={credential.twoFactor} secret emptyLabel="Không có" />
      </div>

      <footer className="flex justify-end pt-1">
        <Link to={claimHref}>
          <button
            type="button"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-sky-300/25 bg-[#0c142b]/85 px-4 text-xs font-semibold text-[#e2ecff] transition-colors hover:border-sky-300/50 hover:bg-[#142042] cursor-pointer"
          >
            <ShieldWarning size={15} weight="duotone" className="text-amber-300" aria-hidden="true" />
            <span>Khiếu nại / Bảo hành</span>
          </button>
        </Link>
      </footer>
    </article>
  );
}
