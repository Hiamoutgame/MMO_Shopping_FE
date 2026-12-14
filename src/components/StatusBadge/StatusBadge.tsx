import React from 'react';
import { cn } from '../../common/libs/cn';

export type StatusTone = 'green' | 'red' | 'amber' | 'blue' | 'gray' | 'violet';

const TONE: Record<StatusTone, { wrap: string; dot: string }> = {
  green: { wrap: 'border-emerald-400/30 bg-emerald-400/15 text-emerald-200', dot: 'bg-emerald-400' },
  red: { wrap: 'border-rose-400/30 bg-rose-400/15 text-rose-200', dot: 'bg-rose-400' },
  amber: { wrap: 'border-amber-400/30 bg-amber-400/15 text-amber-200', dot: 'bg-amber-400' },
  blue: { wrap: 'border-sky-400/30 bg-sky-400/15 text-sky-200', dot: 'bg-sky-400' },
  gray: { wrap: 'border-slate-400/25 bg-slate-400/15 text-[#b4c2e0]', dot: 'bg-slate-400' },
  violet: { wrap: 'border-indigo-400/30 bg-indigo-400/15 text-indigo-200', dot: 'bg-indigo-400' },
};

export interface StatusBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: StatusTone;
  label: string;
}

export function StatusBadge({ tone = 'gray', label, className, ...props }: StatusBadgeProps) {
  const colors = TONE[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider',
        colors.wrap,
        className
      )}
      {...props}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', colors.dot)} />
      {label}
    </span>
  );
}
