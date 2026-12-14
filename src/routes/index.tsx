import { Suspense } from 'react';
import { BrowserRouter, Navigate, Routes, Route } from 'react-router-dom';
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
  WalletPage,
  PolicyPage,
  ContactPage,
  LoginPage,
  RegisterPage,
  NotFoundPage,
  AdminDashboardPage,
  AdminAccountsPage,
  AdminCatalogPage,
  AdminInventoryPage,
  AdminOrdersPage,
  AdminClaimsPage,
  AdminTicketsPage,
  AdminActivityLogsPage,
  AdminIntegrationsPage,
  AdminVouchersPage,
  AdminSeasonsPage,
  AdminPackagesPage,
  AdminPurchasePage,
  AdminProfitPage,
  AdminTestCampaignsPage,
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

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-[100dvh] bg-[#050711] text-[#b4c2e0] font-sans">
      <div className="text-center">
        <div className="w-9 h-9 border-4 border-sky-400/20 border-t-sky-400 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-medium">Đang tải dữ liệu...</p>
      </div>
    </div>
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
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* Main Layout Routes */}
          <Route path={APP_CONSTANTS.ROUTES.HOME} element={<MainLayout pageTitle="TRANG CHỦ"><HomePage /></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.PRODUCTS} element={<MainLayout pageTitle="SÀN KÊNH TIKTOK"><ProductsPage /></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.PRODUCT_DETAIL} element={<MainLayout pageTitle="CHI TIẾT KÊNH"><ProductDetailPage /></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.BUFF} element={<MainLayout pageTitle="BUFF TƯƠNG TÁC"><BuffPage /></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.CART} element={<MainLayout pageTitle="GIỎ HÀNG"><RequireAuth><CartPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.ORDERS} element={<MainLayout pageTitle="ĐƠN HÀNG"><RequireAuth><OrdersPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.ORDER_DETAIL} element={<MainLayout pageTitle="ĐƠN HÀNG"><RequireAuth><OrdersPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.ORDER_PAYMENT} element={<MainLayout pageTitle="THANH TOÁN QR"><RequireAuth><OrderQrPaymentPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.WARRANTY_NEW} element={<MainLayout pageTitle="KHIẾU NẠI / BẢO HÀNH"><RequireAuth><WarrantyCreatePage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.WARRANTIES} element={<MainLayout pageTitle="KHIẾU NẠI / BẢO HÀNH"><RequireAuth><WarrantyListPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.WARRANTY_DETAIL} element={<MainLayout pageTitle="KHIẾU NẠI / BẢO HÀNH"><RequireAuth><WarrantyListPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.WALLET} element={<MainLayout pageTitle="VÍ CỦA TÔI"><RequireAuth><WalletPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.TICKETS} element={<MainLayout pageTitle="YÊU CẦU HỖ TRỢ"><RequireAuth><TicketsPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.TICKET_DETAIL} element={<MainLayout pageTitle="CHI TIẾT HỖ TRỢ"><RequireAuth><TicketDetailPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.FAVORITES} element={<MainLayout pageTitle="SẢN PHẨM ĐÃ THÍCH"><RequireAuth><FavoritesPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.ACCOUNT} element={<MainLayout pageTitle="TÀI KHOẢN CỦA TÔI"><RequireAuth><AccountPage /></RequireAuth></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.SUPPORT} element={<Navigate to={APP_CONSTANTS.ROUTES.CONTACT} replace />} />
          <Route path={APP_CONSTANTS.ROUTES.POLICY} element={<MainLayout pageTitle="CHÍNH SÁCH"><PolicyPage /></MainLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.CONTACT} element={<MainLayout pageTitle="LIÊN HỆ"><ContactPage /></MainLayout>} />
          <Route path="/chung-suc/*" element={<Navigate to={APP_CONSTANTS.ROUTES.BUFF} replace />} />
          <Route path={APP_CONSTANTS.ROUTES.CASHBACK} element={<MainLayout pageTitle="HOÀN PHÍ"><RequireAuth><CashbackCenterPage /></RequireAuth></MainLayout>}>
            <Route index element={<CashbackLinkPage />} />
            <Route path="wallet" element={<CashbackWalletPage />} />
            <Route path="orders" element={<CashbackOrdersPage />} />
            <Route path="orders/:id" element={<CashbackOrdersPage />} />
            <Route path="withdrawals" element={<CashbackWithdrawalsPage />} />
            <Route path="referrals" element={<CashbackReferralsPage />} />
          </Route>
          
          {/* Auth Layout Routes */}
          <Route path={APP_CONSTANTS.ROUTES.LOGIN} element={<AuthLayout><LoginPage /></AuthLayout>} />
          <Route path={APP_CONSTANTS.ROUTES.REGISTER} element={<AuthLayout><RegisterPage /></AuthLayout>} />

          {/* Admin Layout Routes */}
          <Route path="/admin" element={<RequireAdmin><AdminLayout><AdminDashboardPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/accounts" element={<RequireAdmin><AdminLayout><AdminAccountsPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/catalog" element={<RequireAdmin><AdminLayout><AdminCatalogPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/inventory" element={<RequireAdmin><AdminLayout><AdminInventoryPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/orders" element={<RequireAdmin><AdminLayout><AdminOrdersPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/claims" element={<RequireAdmin><AdminLayout><AdminClaimsPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/tickets" element={<RequireAdmin><AdminLayout><AdminTicketsPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/activity-logs" element={<RequireAdmin><AdminLayout><AdminActivityLogsPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/integrations" element={<RequireAdmin><AdminLayout><AdminIntegrationsPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/vouchers" element={<RequireAdmin><AdminLayout><AdminVouchersPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/seasons" element={<RequireAdmin><AdminLayout><AdminSeasonsPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/packages" element={<RequireAdmin><AdminLayout><AdminPackagesPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/purchase" element={<RequireAdmin><AdminLayout><AdminPurchasePage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/profit" element={<RequireAdmin><AdminLayout><AdminProfitPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/test-campaigns" element={<RequireAdmin><AdminLayout><AdminTestCampaignsPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/buff" element={<RequireAdmin><AdminLayout><AdminChungSucPage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/chung-suc" element={<Navigate to="/admin/buff" replace />} />
          <Route path="/admin/finance" element={<RequireAdmin><AdminLayout><AdminFinancePage /></AdminLayout></RequireAdmin>} />
          <Route path="/admin/audit-logs" element={<RequireAdmin><AdminLayout><AdminAuditLogsPage /></AdminLayout></RequireAdmin>} />

          {/* Fallback */}
          <Route path="*" element={<MainLayout pageTitle="404"><NotFoundPage /></MainLayout>} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
