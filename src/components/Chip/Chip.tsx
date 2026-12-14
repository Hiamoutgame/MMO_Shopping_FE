import React from 'react';
import { cn } from '../../common/libs/cn';

export interface ChipProps extends React.HTMLAttributes<HTMLDivElement> {
  status?: 'online' | 'offline' | 'out_of_stock' | 'default';
  dot?: boolean;
}

export function Chip({ status = 'online', dot = false, className, children, ...props }: ChipProps) {
  const badgeStyle = {
    online: 'bg-sky-400/15 border-sky-400/30 text-sky-200',
    offline: 'bg-amber-400/15 border-amber-400/30 text-amber-200',
    out_of_stock: 'bg-rose-400/15 border-rose-400/30 text-rose-200',
    default: 'bg-slate-400/15 border-slate-400/25 text-[#b4c2e0]',
  };

  const dotColor = {
    online: 'bg-sky-400',
    offline: 'bg-amber-400',
    out_of_stock: 'bg-rose-400',
    default: 'bg-slate-400',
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
