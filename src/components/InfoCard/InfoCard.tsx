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
        'galaxy-glass flex items-start gap-4 p-5 rounded-2xl',
        className
      )}
      {...props}
    >
      {icon && (
        <div className="w-11 h-11 shrink-0 rounded-xl bg-sky-400/15 border border-sky-300/25 flex items-center justify-center text-sky-300">
          {icon}
        </div>
      )}
      <div className="flex flex-col gap-1">
        {label && (
          <span className="font-mono text-[11px] font-bold tracking-wider uppercase text-sky-300">
            {label}
          </span>
        )}
        <h4 className="text-base font-bold text-[#f1f5ff]">{title}</h4>
        {desc && <p className="text-sm text-[#b4c2e0] leading-relaxed">{desc}</p>}
      </div>
    </div>
  );
}
