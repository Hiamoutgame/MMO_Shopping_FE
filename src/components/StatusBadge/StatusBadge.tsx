import React from 'react';
import { cn } from '../../common/libs/cn';

export type StatusTone = 'green' | 'red' | 'amber' | 'blue' | 'gray' | 'violet';

const TONE: Record<StatusTone, { wrap: string; dot: string }> = {
  green: { wrap: 'border-emerald-200 bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
  red: { wrap: 'border-rose-200 bg-rose-50 text-rose-700', dot: 'bg-rose-500' },
  amber: { wrap: 'border-amber-200 bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  blue: { wrap: 'border-sky-200 bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  gray: { wrap: 'border-slate-200 bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  violet: { wrap: 'border-violet-200 bg-violet-50 text-violet-700', dot: 'bg-violet-500' },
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
