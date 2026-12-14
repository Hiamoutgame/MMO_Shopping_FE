import React from 'react';
import { Header } from '../components/Header/Header';
import { Footer } from '../components/Footer/Footer';
import { GalaxySpaceCanvas } from '../components/GalaxySpaceCanvas/GalaxySpaceCanvas';

export interface MainLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
}

export function MainLayout({ children, pageTitle }: MainLayoutProps) {
  return (
    <div className="relative min-h-[100dvh] bg-[#050711] text-[#f1f5ff] flex flex-col justify-between selection:bg-sky-500 selection:text-slate-950">
      <GalaxySpaceCanvas />
      <div className="galaxy-nebula" aria-hidden="true" />
      <div className="galaxy-noise" aria-hidden="true" />

      <Header />
      <main className="relative z-10 flex-1 flex flex-col items-center w-full">{children}</main>
      <Footer pageTitle={pageTitle} />
    </div>
  );
}
