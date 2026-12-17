import { ChartPieSlice, Storefront, Headset, Gear, CaretDown, SquaresFour, Wallet } from '@phosphor-icons/react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuthStore } from '../common/stores/useAuthStore';
import { identityApi } from '../common/apis/identityApi';
import { session } from '../common/apis/session';
import { warrantyApi } from '../common/apis/warrantyApi';
import { Button } from '../components/Button/Button';
import { cn } from '../common/libs/cn';
import { APP_CONSTANTS } from '../common/const/app';

const groups = [
  { label: 'Kinh doanh', icon: Storefront, items: [
    ['inventory', 'Kho hàng'], ['orders', 'Đơn hàng'], ['profit', 'Lợi nhuận'],
    ['vouchers', 'Mã giảm giá'], ['buff', 'Buff tương tác'],
  ] },
  { label: 'Khách hàng', icon: Headset, items: [
    ['accounts', 'Tài khoản'], ['claims', 'Khiếu nại'], ['tickets', 'Yêu cầu hỗ trợ'],
  ] },
  { label: 'Tài chính', icon: Wallet, items: [['purchase', 'Nhập hàng & giá vốn'], ['finance', 'Quản lý giao dịch']] },
  { label: 'Hệ thống', icon: Gear, items: [
    ['integrations', 'Kết nối công cụ'], ['activity-logs', 'Nhật ký hoạt động'], ['audit-logs', 'Nhật ký quản trị'],
  ] },
];

export interface AdminLayoutProps {
  children: React.ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const section = useLocation().pathname.split('/')[2];
  const active = groups.find(group => group.items.some(([id]) => id === section));
  const current = active?.items.find(([id]) => id === section)?.[1];
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingClaimsCount, setPendingClaimsCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const loadCount = () => {
      warrantyApi
        .getAdminPendingCount()
        .then((count) => {
          if (!cancelled) setPendingClaimsCount(count);
        })
        .catch(() => undefined);
    };

    loadCount();
    window.addEventListener('mmo:claims-updated', loadCount);
    return () => {
      cancelled = true;
      window.removeEventListener('mmo:claims-updated', loadCount);
    };
  }, []);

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

  const sidebar = (
    <aside className="flex h-full w-64 flex-col border-r border-white/10 bg-[#0C1220]">
      <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
        <div className="grid h-9 w-9 place-items-center rounded-[10px] bg-gradient-to-r from-[#0EA5FF] to-[#7C3DFF]"><ChartPieSlice size={22} weight="fill" /></div>
        <div className="flex flex-col leading-none">
          <span className="font-mono text-[11px] font-extrabold uppercase tracking-[1.4px] text-[#F8FAFC]">
            Admin
          </span>
          <span className="text-[10px] text-slate-400">MMO Shopping</span>
        </div>
      </div>
      <nav aria-label="Quản trị" key={section} className="flex-1 space-y-2 overflow-y-auto p-3">
        <NavLink end to="/admin" onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold text-slate-300 hover:bg-white/5 aria-[current=page]:bg-sky-400/10 aria-[current=page]:text-sky-300">
          <SquaresFour size={19} /> Tổng quan
        </NavLink>
        {groups.map(({ label, icon: Icon, items }) => (
          <details key={label} open={active ? active.label === label : label === 'Kinh doanh'} className="group">
            <summary className={cn('flex cursor-pointer list-none items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold hover:bg-white/5',
              active?.label === label ? 'text-sky-300' : 'text-slate-300')}>
              <Icon size={19} /> {label}
              {label === 'Khách hàng' && pendingClaimsCount > 0 && (
                <span className="rounded-full bg-amber-400/10 px-2 text-xs text-amber-300 group-open:hidden">{pendingClaimsCount}</span>
              )}
              <CaretDown className="ml-auto transition-transform group-open:rotate-180" />
            </summary>
            <div className="ml-5 space-y-1 border-l border-white/10 pl-3">
              {items.map(([id, title]) => (
                <NavLink key={id} to={'/admin/' + id} onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-semibold text-slate-400 hover:bg-white/5 hover:text-white aria-[current=page]:bg-sky-400/10 aria-[current=page]:text-sky-300">
                  {title}
                  {id === 'claims' && pendingClaimsCount > 0 && (
                    <span className="rounded-full bg-amber-400/10 px-2 text-xs text-amber-300">{pendingClaimsCount}</span>
                  )}
                </NavLink>
              ))}
            </div>
          </details>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="mb-3 truncate text-[12px] font-medium text-[#DCE4F8]">
          {user?.displayName || user?.email}
        </div>
        <Button variant="secondary" size="sm" onClick={handleLogout} className="w-full">
          Đăng xuất
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="flex min-h-screen bg-[#07080D] text-white">
      {/* Desktop sidebar */}
      <div className="sticky top-0 hidden h-dvh lg:block lg:shrink-0">{sidebar}</div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute left-0 top-0 h-full">{sidebar}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 bg-[#07080D] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="min-h-11 rounded-[10px] border border-white/10 px-3 py-2 text-[13px] font-bold text-[#DCE4F8] lg:hidden"
          >
            Trình đơn
          </button>
          <div className="flex items-center gap-3 text-sm text-slate-400">
            <span className="hidden sm:inline">{active?.label ?? 'Quản trị'} /</span>
            <strong className="text-slate-100">{current ?? 'Tổng quan'}</strong>
          </div>
          <NavLink to={APP_CONSTANTS.ROUTES.PRODUCTS} className="hidden text-sm font-semibold text-sky-300 sm:block">Xem cửa hàng ↗</NavLink>
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
