import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from '@phosphor-icons/react';
import { cn } from '../../common/libs/cn';
import { formatShortId } from '../../common/libs/formatter';

export interface ShortIdProps {
  value?: string | null;
  fallback?: string;
  className?: string;
}

/**
 * Hiển thị ID rút gọn dạng `abcde....wxyz` cho chuỗi dài hơn 12 ký tự
 * kèm nút sao chép toàn bộ ID vào clipboard.
 */
export function ShortId({ value, fallback = '-', className }: ShortIdProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  if (!value) {
    return <span className={cn('font-mono text-[#566079]', className)}>{fallback}</span>;
  }

  const display = formatShortId(value);

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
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
    <span className={cn('inline-flex max-w-full items-center gap-1.5 font-mono', className)}>
      <span title={value} className="truncate">
        {display}
      </span>
      <button
        type="button"
        onClick={(e) => void handleCopy(e)}
        title={copied ? 'Đã chép' : `Sao chép: ${value}`}
        aria-label={`Sao chép ID ${value}`}
        className={cn(
          'inline-flex shrink-0 cursor-pointer items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-colors',
          copied
            ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
            : 'border-white/10 bg-white/5 text-[#94A3B8] hover:border-[#0EA5FF]/45 hover:text-white',
        )}
      >
        {copied ? (
          <>
            <Check size={11} weight="bold" aria-hidden="true" />
            <span>Đã chép</span>
          </>
        ) : (
          <Copy size={11} weight="regular" aria-hidden="true" />
        )}
      </button>
    </span>
  );
}
