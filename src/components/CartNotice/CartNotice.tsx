import { Link } from 'react-router-dom';
import { APP_CONSTANTS } from '../../common/const/app';
import { cn } from '../../common/libs/cn';
import type { CartNotice as Notice } from '../../hooks/useAddToCart';

export function CartNotice({ notice }: { notice: Notice | null }) {
  if (!notice) return null;
  const isError = notice.tone === 'error';
  return (
    <p
      role={isError ? 'alert' : 'status'}
      className={cn(
        'rounded-xl border px-4 py-3 text-sm',
        isError
          ? 'border-rose-400/30 bg-rose-400/10 text-rose-200'
          : 'border-sky-400/30 bg-sky-400/10 text-sky-100',
      )}
    >
      {notice.text}{' '}
      {!isError && (
        <Link
          to={notice.actionTo ?? APP_CONSTANTS.ROUTES.CART}
          className="font-bold text-sky-300 hover:underline"
        >
          {notice.actionLabel ?? 'Xem giỏ hàng'}
        </Link>
      )}
    </p>
  );
}
