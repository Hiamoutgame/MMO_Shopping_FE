import React from 'react';
import { cn } from '../../common/libs/cn';

export interface ChipProps extends React.HTMLAttributes<HTMLDivElement> {
  status?: 'online' | 'offline' | 'out_of_stock' | 'default';
  dot?: boolean;
}

export function Chip({ status = 'online', dot = false, className, children, ...props }: ChipProps) {
  const badgeStyle = {
    online: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    offline: 'bg-amber-50 border-amber-200 text-amber-700',
    out_of_stock: 'bg-rose-50 border-rose-200 text-rose-700',
    default: 'bg-slate-100 border-slate-200 text-slate-700',
  };

  const dotColor = {
    online: 'bg-emerald-500',
    offline: 'bg-amber-500',
    out_of_stock: 'bg-rose-500',
    default: 'bg-slate-500',
  };

  return (
    <div
      className={cn(
        'inline-flex self-start items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold tracking-wide',
        badgeStyle[status],
        className
      )}
      {...props}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full', dotColor[status])} />}
      {children}
    </div>
  );
}
