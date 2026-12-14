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
        'galaxy-glass flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl px-5 py-12 text-center',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-sky-300/20 bg-sky-400/10 text-sky-300">
        {icon}
      </div>
      <h2 className="text-xl font-extrabold text-[#f1f5ff] sm:text-2xl">{title}</h2>
      <p className="max-w-md text-sm leading-relaxed text-[#b4c2e0]">{description}</p>
      {action && <div className="mt-1">{action}</div>}
    </section>
  );
}
