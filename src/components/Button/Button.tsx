import React from 'react';
import { cn } from '../../common/libs/cn';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', children, ...props }, ref) => {
    const baseStyles =
      'inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none active:scale-[0.97]';

    const variantStyles = {
      primary:
        'bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] text-white shadow-[0_0_20px_rgba(14,165,233,0.3)] hover:brightness-110 hover:shadow-[0_0_26px_rgba(56,189,248,0.45)]',
      secondary:
        'bg-[#0c142b]/80 border border-sky-300/20 text-[#e2ecff] hover:bg-[#142042] hover:border-sky-300/40',
      ghost:
        'bg-transparent text-[#b4c2e0] hover:text-white hover:bg-white/10',
    };

    const sizeStyles = {
      sm: 'text-xs px-3.5 py-2 rounded-full',
      md: 'text-sm px-5 py-2.5 rounded-full',
      lg: 'text-[15px] px-6 py-3 rounded-full',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
