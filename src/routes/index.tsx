import { Suspense } from 'react';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  matchPath,
  useLocation,
} from 'react-router-dom';
import { APP_CONSTANTS } from '../common/const/app';
import { MainLayout, AuthLayout, AdminLayout } from '../layouts';
import { RequireAuth } from '../components/RequireAuth/RequireAuth';
import { RequireAdmin } from '../components/RequireAdmin/RequireAdmin';
import { useSessionRestore } from '../hooks/useSessionRestore';
import {
  HomePage,
  ProductsPage,
  ProductDetailPage,
  BuffPage,
  CartPage,
  OrdersPage,
  OrderQrPaymentPage,
  WarrantyCreatePage,
  WarrantyListPage,
  TicketsPage,
  TicketDetailPage,
  FavoritesPage,
  AccountPage,
  PartnerApiPage,
  WalletPage,
  PolicyPage,
  ContactPage,
  LoginPage,
  RegisterPage,
  NotFoundPage,
  AdminDashboardPage,
  AdminAccountsPage,
  AdminInventoryPage,
  AdminOrdersPage,
  AdminClaimsPage,
  AdminTicketsPage,
  AdminActivityLogsPage,
  AdminIntegrationsPage,
  AdminVouchersPage,
  AdminPurchasePage,
  AdminProfitPage,
  AdminFinancePage,
  AdminAuditLogsPage,
  CashbackCenterPage,
  CashbackLinkPage,
  CashbackWalletPage,
  CashbackOrdersPage,
  CashbackWithdrawalsPage,
  CashbackReferralsPage,
  AdminChungSucPage,
} from './lazyComponents';

const ROUTE_PAGE_TITLES: ReadonlyArray<{ pattern: string; title: string }> = [
  { pattern: APP_CONSTANTS.ROUTES.HOME, title: 'TRANG CHỦ' },
  { pattern: APP_CONSTANTS.ROUTES.PRODUCTS, title: 'SÀN KÊNH TIKTOK' },
  { pattern: APP_CONSTANTS.ROUTES.PRODUCT_DETAIL, title: 'CHI TIẾT KÊNH' },
  { pattern: APP_CONSTANTS.ROUTES.BUFF, title: 'BUFF TƯƠNG TÁC' },
  { pattern: APP_CONSTANTS.ROUTES.CART, title: 'GIỎ HÀNG' },
  { pattern: APP_CONSTANTS.ROUTES.ORDER_PAYMENT, title: 'THANH TOÁN QR' },
  { pattern: APP_CONSTANTS.ROUTES.ORDER_DETAIL, title: 'ĐƠN HÀNG' },
  { pattern: APP_CONSTANTS.ROUTES.ORDERS, title: 'ĐƠN HÀNG' },
  { pattern: APP_CONSTANTS.ROUTES.WARRANTY_NEW, title: 'KHIẾU NẠI / BẢO HÀNH' },
  { pattern: APP_CONSTANTS.ROUTES.WARRANTY_DETAIL, title: 'KHIẾU NẠI / BẢO HÀNH' },
  { pattern: APP_CONSTANTS.ROUTES.WARRANTIES, title: 'KHIẾU NẠI / BẢO HÀNH' },
  { pattern: APP_CONSTANTS.ROUTES.WALLET, title: 'VÍ CỦA TÔI' },
  { pattern: APP_CONSTANTS.ROUTES.TICKET_DETAIL, title: 'CHI TIẾT HỖ TRỢ' },
  { pattern: APP_CONSTANTS.ROUTES.TICKETS, title: 'YÊU CẦU HỖ TRỢ' },
  { pattern: APP_CONSTANTS.ROUTES.FAVORITES, title: 'SẢN PHẨM ĐÃ THÍCH' },
  { pattern: APP_CONSTANTS.ROUTES.PARTNER_API, title: 'TÍCH HỢP PARTNER API' },
  { pattern: APP_CONSTANTS.ROUTES.ACCOUNT, title: 'TÀI KHOẢN CỦA TÔI' },
  { pattern: APP_CONSTANTS.ROUTES.POLICY, title: 'CHÍNH SÁCH' },
  { pattern: APP_CONSTANTS.ROUTES.CONTACT, title: 'LIÊN HỆ' },
  { pattern: `${APP_CONSTANTS.ROUTES.CASHBACK}/*`, title: 'HOÀN PHÍ' },
  { pattern: APP_CONSTANTS.ROUTES.CASHBACK, title: 'HOÀN PHÍ' },
];

function resolveMainPageTitle(pathname: string): string {
  for (const entry of ROUTE_PAGE_TITLES) {
    if (matchPath(entry.pattern, pathname)) {
      return entry.title;
    }
  }
  return '404';
}

function PageLoadingFallback() {
  return (
    <div className="flex flex-1 items-center justify-center min-h-[50dvh] text-[#b4c2e0] font-sans">
      <div className="text-center">
        <div className="w-9 h-9 border-4 border-sky-400/20 border-t-sky-400 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-medium">Đang tải dữ liệu...</p>
      </div>
    </div>
  );
}

function MainLayoutOutlet() {
  const { pathname } = useLocation();
  return (
    <MainLayout pageTitle={resolveMainPageTitle(pathname)}>
      <Suspense fallback={<PageLoadingFallback />}>
        <Outlet />
      </Suspense>
    </MainLayout>
  );
}

function AuthLayoutOutlet() {
  return (
    <AuthLayout>
      <Suspense fallback={<PageLoadingFallback />}>
        <Outlet />
      </Suspense>
    </AuthLayout>
  );
}

function AdminLayoutOutlet() {
  return (
    <RequireAdmin>
      <AdminLayout>
        <Suspense fallback={<PageLoadingFallback />}>
          <Outlet />
        </Suspense>
      </AdminLayout>
    </RequireAdmin>
  );
}

function SessionRestoreBridge() {
  useSessionRestore();
  return null;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <SessionRestoreBridge />
      <Routes>
        {/* Main Layout Routes (persistent canvas, header, and footer across navigation) */}
        <Route element={<MainLayoutOutlet />}>
          <Route path={APP_CONSTANTS.ROUTES.HOME} element={<HomePage />} />
          <Route path={APP_CONSTANTS.ROUTES.PRODUCTS} element={<ProductsPage />} />
          <Route path={APP_CONSTANTS.ROUTES.PRODUCT_DETAIL} element={<ProductDetailPage />} />
          <Route path={APP_CONSTANTS.ROUTES.BUFF} element={<BuffPage />} />
          <Route path={APP_CONSTANTS.ROUTES.CART} element={<RequireAuth><CartPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.ORDERS} element={<RequireAuth><OrdersPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.ORDER_DETAIL} element={<RequireAuth><OrdersPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.ORDER_PAYMENT} element={<RequireAuth><OrderQrPaymentPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.WARRANTY_NEW} element={<RequireAuth><WarrantyCreatePage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.WARRANTIES} element={<RequireAuth><WarrantyListPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.WARRANTY_DETAIL} element={<RequireAuth><WarrantyListPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.WALLET} element={<RequireAuth><WalletPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.TICKETS} element={<RequireAuth><TicketsPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.TICKET_DETAIL} element={<RequireAuth><TicketDetailPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.FAVORITES} element={<RequireAuth><FavoritesPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.ACCOUNT} element={<RequireAuth><AccountPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.PARTNER_API} element={<RequireAuth><PartnerApiPage /></RequireAuth>} />
          <Route path={APP_CONSTANTS.ROUTES.SUPPORT} element={<Navigate to={APP_CONSTANTS.ROUTES.CONTACT} replace />} />
          <Route path={APP_CONSTANTS.ROUTES.POLICY} element={<PolicyPage />} />
          <Route path={APP_CONSTANTS.ROUTES.CONTACT} element={<ContactPage />} />
          <Route path="/chung-suc/*" element={<Navigate to={APP_CONSTANTS.ROUTES.BUFF} replace />} />
          <Route path={APP_CONSTANTS.ROUTES.CASHBACK} element={<RequireAuth><CashbackCenterPage /></RequireAuth>}>
            <Route index element={<CashbackLinkPage />} />
            <Route path="wallet" element={<CashbackWalletPage />} />
            <Route path="orders" element={<CashbackOrdersPage />} />
            <Route path="orders/:id" element={<CashbackOrdersPage />} />
            <Route path="withdrawals" element={<CashbackWithdrawalsPage />} />
            <Route path="referrals" element={<CashbackReferralsPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Auth Layout Routes */}
        <Route element={<AuthLayoutOutlet />}>
          <Route path={APP_CONSTANTS.ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={APP_CONSTANTS.ROUTES.REGISTER} element={<RegisterPage />} />
        </Route>

        {/* Admin Layout Routes */}
        <Route element={<AdminLayoutOutlet />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/accounts" element={<AdminAccountsPage />} />
          <Route path="/admin/catalog" element={<Navigate to="/admin/inventory" replace />} />
          <Route path="/admin/inventory" element={<AdminInventoryPage />} />
          <Route path="/admin/orders" element={<AdminOrdersPage />} />
          <Route path="/admin/claims" element={<AdminClaimsPage />} />
          <Route path="/admin/tickets" element={<AdminTicketsPage />} />
          <Route path="/admin/activity-logs" element={<AdminActivityLogsPage />} />
          <Route path="/admin/integrations" element={<AdminIntegrationsPage />} />
          <Route path="/admin/vouchers" element={<AdminVouchersPage />} />
          <Route path="/admin/purchase" element={<AdminPurchasePage />} />
          <Route path="/admin/profit" element={<AdminProfitPage />} />
          <Route path="/admin/buff" element={<AdminChungSucPage />} />
          <Route path="/admin/chung-suc" element={<Navigate to="/admin/buff" replace />} />
          <Route path="/admin/finance" element={<AdminFinancePage />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
