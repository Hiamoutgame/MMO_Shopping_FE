import React from 'react';
import { Link } from 'react-router-dom';
import { Storefront } from '@phosphor-icons/react';
import { APP_CONSTANTS } from '../common/const/app';

export interface AuthLayoutProps {
  children: React.ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-slate-900 flex flex-col items-center justify-center p-4">
      <Link to={APP_CONSTANTS.ROUTES.HOME} className="flex items-center gap-2.5 mb-8 group">
        <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white shadow-xs flex items-center justify-center group-hover:scale-105 transition-transform">
          <Storefront size={22} weight="duotone" />
        </div>
        <span className="font-extrabold text-xl tracking-tight text-slate-900">MMO Shopping</span>
      </Link>

      <main className="w-full max-w-md">{children}</main>
    </div>
  );
}
