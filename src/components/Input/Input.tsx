import React from 'react';
import { cn } from '../../common/libs/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        {icon && (
          <div className="absolute left-3.5 pointer-events-none text-[#7c8eb5] flex items-center justify-center">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          className={cn(
            'w-full h-11 bg-[#060b18]/80 border border-sky-300/20 rounded-xl px-4 text-sm text-[#f1f5ff] placeholder:text-[#7c8eb5] outline-none transition-[border-color,box-shadow,background-color] duration-150 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20',
            icon && 'pl-10',
            className
          )}
          {...props}
        />
      </div>
    );
  }
);

Input.displayName = 'Input';
