import { useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { CaretDown, List, ShoppingCart, Storefront, X } from '@phosphor-icons/react';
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
  const { pathname } = useLocation();
  const totalItems = useCartStore(selectCartCount);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const favoritesLoaded = useFavoritesStore((state) => state.loaded);
  const favoritesCount = useFavoritesStore((state) => state.favoriteIds.length);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productsMenuOpen, setProductsMenuOpen] = useState(false);
  const [productsMenuDismissed, setProductsMenuDismissed] = useState(false);
  const productsTriggerRef = useRef<HTMLAnchorElement>(null);

  const isProductsListActive =
    pathname === APP_CONSTANTS.ROUTES.PRODUCTS ||
    pathname.startsWith(`${APP_CONSTANTS.ROUTES.PRODUCTS}/`);
  const isFavoritesActive = pathname === APP_CONSTANTS.ROUTES.FAVORITES;
  const isProductsActive = isProductsListActive || isFavoritesActive;
  const isProductsDropdownVisible = productsMenuOpen && !productsMenuDismissed;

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
          {navLinks.map((link) =>
            link.path === APP_CONSTANTS.ROUTES.PRODUCTS ? (
              <div
                key={link.path}
                className="relative group"
                onMouseEnter={() => {
                  setProductsMenuOpen(true);
                  setProductsMenuDismissed(false);
                }}
                onMouseLeave={() => {
                  setProductsMenuOpen(false);
                  setProductsMenuDismissed(false);
                }}
                onFocus={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setProductsMenuOpen(true);
                    setProductsMenuDismissed(false);
                  }
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setProductsMenuOpen(false);
                    setProductsMenuDismissed(false);
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    setProductsMenuOpen(false);
                    setProductsMenuDismissed(true);
                    productsTriggerRef.current?.focus();
                  }
                }}
              >
                <Link
                  ref={productsTriggerRef}
                  to={APP_CONSTANTS.ROUTES.PRODUCTS}
                  aria-haspopup="true"
                  aria-expanded={isProductsDropdownVisible}
                  onClick={() => {
                    setProductsMenuOpen(false);
                    setProductsMenuDismissed(true);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 rounded-full text-sm transition-[background-color,color,border-color] duration-150',
                    isProductsActive
                      ? 'bg-sky-400/15 text-sky-300 border border-sky-400/30 font-bold'
                      : 'text-[#b4c2e0] font-medium border border-transparent hover:text-white hover:bg-white/5'
                  )}
                >
                  <span>{link.label}</span>
                  <CaretDown
                    size={13}
                    weight="bold"
                    className={cn(
                      'transition-transform duration-150',
                      !productsMenuDismissed && 'group-hover:rotate-180 group-focus-within:rotate-180'
                    )}
                  />
                </Link>

                <div
                  className={cn(
                    'absolute left-0 top-full z-50 w-52 pt-2',
                    productsMenuDismissed
                      ? 'hidden'
                      : 'hidden group-hover:block group-focus-within:block'
                  )}
                >
                  <div className="rounded-xl border border-sky-300/15 bg-[#070c1b]/95 p-1.5 shadow-lg backdrop-blur-md">
                    <Link
                      to={APP_CONSTANTS.ROUTES.PRODUCTS}
                      onClick={() => {
                        setProductsMenuOpen(false);
                        setProductsMenuDismissed(true);
                      }}
                      className={cn(
                        'flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                        isProductsListActive
                          ? 'bg-sky-400/15 text-sky-300 font-semibold'
                          : 'text-[#b4c2e0] font-medium hover:bg-white/5 hover:text-white'
                      )}
                    >
                      <span>Tất cả kênh</span>
                    </Link>
                    {isAuthenticated && (
                      <Link
                        to={APP_CONSTANTS.ROUTES.FAVORITES}
                        onClick={() => {
                          setProductsMenuOpen(false);
                          setProductsMenuDismissed(true);
                        }}
                        className={cn(
                          'mt-0.5 flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                          isFavoritesActive
                            ? 'bg-sky-400/15 text-sky-300 font-semibold'
                            : 'text-[#b4c2e0] font-medium hover:bg-white/5 hover:text-white'
                        )}
                      >
                        <span>Kênh đã thích</span>
                        {favoritesLoaded && (
                          <span className="rounded-full bg-sky-400/15 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-sky-300">
                            {favoritesCount}
                          </span>
                        )}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : (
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
            )
          )}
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
            {navLinks.map((link) =>
              link.path === APP_CONSTANTS.ROUTES.PRODUCTS ? (
                <div key={link.path} className="grid gap-1">
                  <Link
                    to={link.path}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors',
                      isProductsActive
                        ? 'bg-sky-400/15 text-sky-300'
                        : 'text-[#b4c2e0] hover:bg-white/5 hover:text-white'
                    )}
                  >
                    {link.label}
                  </Link>
                  {isAuthenticated && (
                    <NavLink
                      to={APP_CONSTANTS.ROUTES.FAVORITES}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'ml-4 flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium transition-colors',
                          isActive
                            ? 'bg-sky-400/15 text-sky-300 font-semibold'
                            : 'text-[#94a3b8] hover:bg-white/5 hover:text-white'
                        )
                      }
                    >
                      <span>Kênh đã thích</span>
                      {favoritesLoaded && (
                        <span className="rounded-full bg-sky-400/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-sky-300">
                          {favoritesCount}
                        </span>
                      )}
                    </NavLink>
                  )}
                </div>
              ) : (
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
              )
            )}
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sky-300/15 pt-3 sm:hidden">
            {isAuthenticated ? (
              <>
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
