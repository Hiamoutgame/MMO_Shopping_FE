import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from '@phosphor-icons/react';
import { cn } from '../../common/libs/cn';

export interface CopyableFieldProps {
  label: string;
  value: string;
  mono?: boolean;
  highlight?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Displays a copyable credential or bank transfer field with a 44px touch target
 * and transient "Đã chép" feedback.
 */
export function CopyableField({
  label,
  value,
  mono = true,
  highlight = false,
  disabled = false,
  className,
}: CopyableFieldProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const handleCopy = async () => {
    if (disabled || !value) return;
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
    <div
      className={cn(
        'flex items-center justify-between gap-3 rounded-xl border border-sky-300/20 bg-[#060b18]/85 px-3.5 py-2.5 min-w-0',
        className
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#7c8eb5]">{label}</p>
        <p
          className={cn(
            'truncate text-sm font-bold',
            mono && 'font-mono tabular-nums',
            highlight ? 'text-sky-300' : 'text-[#f1f5ff]'
          )}
        >
          {value}
        </p>
      </div>

      <button
        type="button"
        disabled={disabled}
        onClick={() => void handleCopy()}
        aria-label={`Sao chép ${label}`}
        className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-sky-300/25 bg-[#0c142b]/85 px-3.5 text-xs font-semibold text-sky-200 transition-[background-color,border-color,transform] duration-150 hover:border-sky-300/50 hover:bg-[#142042] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
      >
        {copied ? (
          <>
            <Check size={14} weight="bold" aria-hidden="true" className="text-emerald-300" />
            <span className="text-emerald-200">Đã chép</span>
          </>
        ) : (
          <>
            <Copy size={14} weight="regular" aria-hidden="true" />
            <span>Sao chép</span>
          </>
        )}
      </button>
    </div>
  );
}
