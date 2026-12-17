import type { ReactNode } from 'react';
import { cn } from '../../common/libs/cn';
import type { AccountAvailability } from '../../common/models/product';

export type AccountBadgeVariant =
  | 'availability'
  | 'category'
  | 'tag'
  | 'capability';

export interface AccountBadgeProps {
  variant?: AccountBadgeVariant;
  availability?: AccountAvailability;
  label: string;
  icon?: ReactNode;
  size?: 'sm' | 'md';
  className?: string;
}

const AVAILABILITY_STYLES: Record<AccountAvailability, string> = {
  AVAILABLE: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300',
  RESERVED: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
  SOLD: 'border-rose-400/35 bg-rose-500/15 text-rose-300',
};

const VARIANT_STYLES: Record<Exclude<AccountBadgeVariant, 'availability'>, string> = {
  category: 'border-amber-400/30 bg-amber-500/15 text-amber-200',
  tag: 'border-sky-300/25 bg-sky-400/10 text-sky-200',
  capability: 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200',
};

export function AccountBadge({
  variant = 'tag',
  availability = 'AVAILABLE',
  label,
  icon,
  size = 'sm',
  className,
}: AccountBadgeProps) {
  const toneClass =
    variant === 'availability'
      ? AVAILABILITY_STYLES[availability]
      : VARIANT_STYLES[variant];

  const sizeClass =
    size === 'md'
      ? 'px-3 py-1 text-xs'
      : 'px-2.5 py-0.5 text-[11px]';

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold leading-tight',
        toneClass,
        sizeClass,
        className
      )}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
