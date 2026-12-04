import React from 'react';
import { cn } from '../../common/libs/cn';

export interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <section
      className={cn(
        'flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center shadow-xs',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        {icon}
      </div>
      <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">{title}</h2>
      <p className="max-w-md text-sm leading-relaxed text-slate-600">{description}</p>
      {action && <div className="mt-1">{action}</div>}
    </section>
  );
}
