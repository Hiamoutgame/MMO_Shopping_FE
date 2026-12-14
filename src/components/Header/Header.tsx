import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { List, ShoppingCart, Storefront, X } from '@phosphor-icons/react';
import { APP_CONSTANTS, FEATURE_FLAGS } from '../../common/const/app';
import { selectCartCount, useCartStore } from '../../common/stores/useCartStore';
import { useAuthStore } from '../../common/stores/useAuthStore';
import { useFavoritesStore } from '../../common/stores/useFavoritesStore';
import { identityApi } from '../../common/apis/identityApi';
import { session } from '../../common/apis/session';
import { Button } from '../Button/Button';
import { cn } from '../../common/libs/cn';

export function Header() {
  const navigate = useNavigate();
  const totalItems = useCartStore(selectCartCount);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Sàn kênh TikTok', path: APP_CONSTANTS.ROUTES.PRODUCTS },
    { label: 'Buff tương tác', path: APP_CONSTANTS.ROUTES.BUFF },
    ...(isAuthenticated
      ? [
          { label: 'Đơn hàng', path: APP_CONSTANTS.ROUTES.ORDERS },
          { label: 'Ví của tôi', path: APP_CONSTANTS.ROUTES.WALLET },
        ]
      : []),
    { label: 'Chính sách', path: APP_CONSTANTS.ROUTES.POLICY },
    { label: 'Liên hệ', path: APP_CONSTANTS.ROUTES.CONTACT },
    ...(FEATURE_FLAGS.CASHBACK ? [{ label: 'Hoàn phí', path: APP_CONSTANTS.ROUTES.CASHBACK }] : []),
  ];

  const handleLogout = async () => {
    const refreshToken = session.getRefreshToken();
    try {
      await identityApi.logout(refreshToken ? { refreshToken } : {});
    } catch {
      // Luôn dọn local session kể cả khi API lỗi.
    }
    useFavoritesStore.getState().reset();
    clearAuth();
    navigate(APP_CONSTANTS.ROUTES.PRODUCTS, { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-sky-300/15 bg-[#060a17]/75 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <Link to={APP_CONSTANTS.ROUTES.HOME} className="flex items-center gap-2.5 shrink-0 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0ea5e9] to-[#2563eb] text-white shadow-[0_0_20px_rgba(14,165,233,0.35)] transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-105">
            <Storefront size={20} weight="duotone" />
          </div>
          <span className="text-base font-extrabold tracking-tight text-[#f1f5ff]">
            MMO Shopping
          </span>
        </Link>

        {/* Center: Single-line Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap px-3.5 py-2 rounded-full text-sm transition-[background-color,color,border-color] duration-150',
                  isActive
                    ? 'bg-sky-400/15 text-sky-300 border border-sky-400/30 font-bold'
                    : 'text-[#b4c2e0] font-medium border border-transparent hover:text-white hover:bg-white/5'
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            aria-label="Giỏ hàng"
            to={APP_CONSTANTS.ROUTES.CART}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-sky-300/20 bg-[#0b1328]/80 text-[#d8e3ff] transition-[background-color,border-color,color] duration-150 hover:bg-[#132042] hover:border-sky-300/40 hover:text-white"
          >
            <ShoppingCart size={18} weight="regular" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-sky-400 text-[10px] font-extrabold tabular-nums text-slate-950 shadow-[0_0_10px_rgba(56,189,248,0.5)]">
                {totalItems}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                className="hidden sm:block text-sm font-semibold text-[#b4c2e0] transition-colors hover:text-white"
                to={APP_CONSTANTS.ROUTES.FAVORITES}
              >
                Đã thích
              </Link>
              <Link
                className="hidden sm:block text-sm font-semibold text-[#b4c2e0] transition-colors hover:text-white"
                to={APP_CONSTANTS.ROUTES.TICKETS}
              >
                Hỗ trợ
              </Link>
              <Link
                className="hidden sm:block max-w-[140px] truncate text-sm font-semibold text-[#d8e3ff] transition-colors hover:text-sky-300"
                to={APP_CONSTANTS.ROUTES.ACCOUNT}
                title="Tài khoản của tôi"
              >
                {user?.displayName || user?.email}
              </Link>
              {user?.role === 'admin' && (
                <Link className="hidden sm:block" to={APP_CONSTANTS.ROUTES.ADMIN}>
                  <Button variant="secondary" size="sm">
                    Admin
                  </Button>
                </Link>
              )}
              <Button variant="secondary" size="sm" onClick={handleLogout} className="hidden sm:inline-flex">
                Đăng xuất
              </Button>
            </>
          ) : (
            <>
              <Link className="hidden sm:block" to={APP_CONSTANTS.ROUTES.LOGIN}>
                <Button variant="secondary" size="sm">
                  Đăng nhập
                </Button>
              </Link>
              <Link className="hidden sm:block" to={APP_CONSTANTS.ROUTES.REGISTER}>
                <Button variant="primary" size="sm">
                  Đăng ký
                </Button>
              </Link>
            </>
          )}

          <button
            type="button"
            aria-label="Mở điều hướng"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-sky-300/20 bg-[#0b1328]/80 text-[#d8e3ff] lg:hidden cursor-pointer"
          >
            {mobileOpen ? <X size={18} weight="bold" /> : <List size={18} weight="bold" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-sky-300/15 bg-[#070c1b]/95 backdrop-blur-md px-4 py-3 shadow-lg lg:hidden">
          <nav className="grid gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                    isActive
                      ? 'bg-sky-400/15 text-sky-300'
                      : 'text-[#b4c2e0] hover:bg-white/5 hover:text-white'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sky-300/15 pt-3 sm:hidden">
            {isAuthenticated ? (
              <>
                <Link to={APP_CONSTANTS.ROUTES.FAVORITES} onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" size="sm">Đã thích</Button>
                </Link>
                <Link to={APP_CONSTANTS.ROUTES.TICKETS} onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" size="sm">Hỗ trợ</Button>
                </Link>
                <Link to={APP_CONSTANTS.ROUTES.ACCOUNT} onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" size="sm">Tài khoản</Button>
                </Link>
                {user?.role === 'admin' && (
                  <Link to={APP_CONSTANTS.ROUTES.ADMIN} onClick={() => setMobileOpen(false)}>
                    <Button variant="secondary" size="sm">Admin</Button>
                  </Link>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setMobileOpen(false);
                    handleLogout();
                  }}
                >
                  Đăng xuất
                </Button>
              </>
            ) : (
              <>
                <Link to={APP_CONSTANTS.ROUTES.LOGIN} onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" size="sm">Đăng nhập</Button>
                </Link>
                <Link to={APP_CONSTANTS.ROUTES.REGISTER} onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" size="sm">Đăng ký</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
