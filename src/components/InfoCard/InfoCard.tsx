import React from 'react';
import { cn } from '../../common/libs/cn';

export interface InfoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  label?: string;
  title: string;
  desc?: string;
}

export function InfoCard({
  icon,
  label,
  title,
  desc,
  className,
  ...props
}: InfoCardProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-4 p-5 rounded-2xl bg-white border border-slate-200 shadow-xs',
        className
      )}
      {...props}
    >
      {icon && (
        <div className="w-11 h-11 shrink-0 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
          {icon}
        </div>
      )}
      <div className="flex flex-col gap-1">
        {label && (
          <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-emerald-700">
            {label}
          </span>
        )}
        <h4 className="text-base font-bold text-slate-900">{title}</h4>
        {desc && <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>}
      </div>
    </div>
  );
}
