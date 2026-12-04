import { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { List, ShoppingCart, Storefront, X } from '@phosphor-icons/react';
import { APP_CONSTANTS, FEATURE_FLAGS } from '../../common/const/app';
import { useCartStore } from '../../common/stores/useCartStore';
import { useAuthStore } from '../../common/stores/useAuthStore';
import { identityApi } from '../../common/apis/identityApi';
import { session } from '../../common/apis/session';
import { Button } from '../Button/Button';
import { cn } from '../../common/libs/cn';

export function Header() {
  const navigate = useNavigate();
  const totalItems = useCartStore((state) => state.getTotalItems());
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: 'Sàn kênh TikTok', path: APP_CONSTANTS.ROUTES.PRODUCTS },
    { label: 'Buff tương tác', path: APP_CONSTANTS.ROUTES.BUFF },
    ...(isAuthenticated ? [{ label: 'Ví của tôi', path: APP_CONSTANTS.ROUTES.WALLET }] : []),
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
    clearAuth();
    navigate(APP_CONSTANTS.ROUTES.PRODUCTS, { replace: true });
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand */}
        <Link to={APP_CONSTANTS.ROUTES.HOME} className="flex items-center gap-2.5 shrink-0 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs transition-transform group-hover:scale-105">
            <Storefront size={20} weight="duotone" />
          </div>
          <span className="text-base font-extrabold tracking-tight text-slate-900">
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
                  'whitespace-nowrap px-3.5 py-2 rounded-full text-sm transition-colors',
                  isActive
                    ? 'bg-emerald-50 text-emerald-700 font-bold'
                    : 'text-slate-600 font-medium hover:text-slate-900 hover:bg-slate-100'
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
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <ShoppingCart size={18} weight="regular" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white shadow-xs">
                {totalItems}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <>
              <span className="hidden sm:block max-w-[140px] truncate text-sm font-semibold text-slate-700">
                {user?.displayName || user?.email}
              </span>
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
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 lg:hidden"
          >
            {mobileOpen ? <X size={18} weight="bold" /> : <List size={18} weight="bold" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden">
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
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 sm:hidden">
            {isAuthenticated ? (
              <>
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
