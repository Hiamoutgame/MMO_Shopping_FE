import React from 'react';
import { Link } from 'react-router-dom';
import { Storefront } from '@phosphor-icons/react';
import { APP_CONSTANTS } from '../common/const/app';
import { GalaxySpaceCanvas } from '../components/GalaxySpaceCanvas/GalaxySpaceCanvas';

export interface AuthLayoutProps {
  children: React.ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="relative min-h-[100dvh] bg-[#050711] text-[#f1f5ff] flex flex-col items-center justify-center p-4 selection:bg-sky-500 selection:text-slate-950">
      <GalaxySpaceCanvas />
      <div className="galaxy-nebula" aria-hidden="true" />
      <div className="galaxy-noise" aria-hidden="true" />

      <Link to={APP_CONSTANTS.ROUTES.HOME} className="relative z-10 flex items-center gap-2.5 mb-8 group">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0ea5e9] to-[#2563eb] text-white shadow-[0_0_22px_rgba(14,165,233,0.4)] flex items-center justify-center group-hover:scale-105 transition-transform duration-150">
          <Storefront size={22} weight="duotone" />
        </div>
        <span className="font-extrabold text-xl tracking-tight text-[#f1f5ff]">MMO Shopping</span>
      </Link>

      <main className="relative z-10 w-full max-w-md">{children}</main>
    </div>
  );
}
