import { Link } from 'react-router-dom';
import { Storefront } from '@phosphor-icons/react';
import { APP_CONSTANTS } from '../../common/const/app';

export interface FooterProps {
  pageTitle?: string;
}

export function Footer({ pageTitle = 'TRANG CHỦ' }: FooterProps) {
  return (
    <footer className="relative z-10 w-full border-t border-sky-300/15 bg-[#050814]/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#0ea5e9] to-[#2563eb] text-white">
            <Storefront size={15} weight="duotone" />
          </div>
          <span className="text-sm font-bold text-[#f1f5ff]">MMO Shopping</span>
          <span className="font-mono text-xs text-[#7c8eb5]">/ {pageTitle}</span>
        </div>

        <nav className="flex flex-wrap items-center gap-5 text-xs font-medium text-[#b4c2e0]">
          <Link to={APP_CONSTANTS.ROUTES.PRODUCTS} className="hover:text-sky-300 transition-colors">
            Sàn kênh TikTok
          </Link>
          <Link to={APP_CONSTANTS.ROUTES.BUFF} className="hover:text-sky-300 transition-colors">
            Buff tương tác
          </Link>
          <Link to={APP_CONSTANTS.ROUTES.POLICY} className="hover:text-sky-300 transition-colors">
            Điều khoản &amp; Bảo mật
          </Link>
          <Link to={APP_CONSTANTS.ROUTES.CONTACT} className="hover:text-sky-300 transition-colors">
            Liên hệ
          </Link>
        </nav>
      </div>
    </footer>
  );
}
