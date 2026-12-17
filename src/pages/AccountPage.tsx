import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Key, Lifebuoy, Package, SignOut, UserCircle, Wallet } from '@phosphor-icons/react';
import { identityApi } from '../common/apis/identityApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { ACCOUNT_STATUS_LABELS, labelOf, ROLE_CODE_LABELS } from '../common/libs/labels';
import { useAuthStore } from '../common/stores/useAuthStore';
import { useFavoritesStore } from '../common/stores/useFavoritesStore';
import { Button } from '../components/Button/Button';
import { ConfirmDialog } from '../components/ConfirmDialog/ConfirmDialog';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { StatusBadge, type StatusTone } from '../components/StatusBadge/StatusBadge';

function accountTone(status?: string): StatusTone {
  switch (status?.toUpperCase()) {
    case 'ACTIVE':
      return 'green';
    case 'SUSPENDED':
      return 'red';
    case 'INACTIVE':
    default:
      return 'gray';
  }
}

export default function AccountPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmLogoutAll = async () => {
    setLoggingOutAll(true);
    setError(null);
    try {
      await identityApi.logoutAll();
      useFavoritesStore.getState().reset();
      clearAuth();
      setConfirmOpen(false);
      navigate(APP_CONSTANTS.ROUTES.LOGIN, { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      setError(readApiError(err, 'Không thể đăng xuất khỏi mọi thiết bị.'));
    } finally {
      setLoggingOutAll(false);
    }
  };

  return (
    <PageContainer className="max-w-4xl">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-extrabold text-[#f1f5ff] sm:text-3xl">Tài khoản của tôi</h1>
        <p className="text-sm text-[#94a3b8]">
          Thông tin hồ sơ cá nhân và quản lý phiên đăng nhập trên các thiết bị.
        </p>
      </div>

      {error && (
        <div
          className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          {error}
        </div>
      )}

      <section className="galaxy-glass flex flex-col gap-5 rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-sky-400/30 bg-sky-500/15 text-sky-300">
              <UserCircle size={28} weight="duotone" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#f1f5ff]">
                {user?.displayName || 'Thành viên MMO Shopping'}
              </h2>
              <p className="text-xs text-[#94a3b8]">{user?.email || 'Chưa có thông tin email'}</p>
            </div>
          </div>
          {user?.status && (
            <StatusBadge
              tone={accountTone(user.status)}
              label={labelOf(ACCOUNT_STATUS_LABELS, user.status)}
            />
          )}
        </div>

        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#0b1328]/70 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">Email</dt>
            <dd className="mt-1 break-all text-sm font-semibold text-[#f1f5ff]">
              {user?.email || '—'}
            </dd>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0b1328]/70 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">
              Tên hiển thị
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f1f5ff]">
              {user?.displayName || 'Chưa cập nhật'}
            </dd>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0b1328]/70 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">
              Vai trò
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f1f5ff]">
              {user?.role ? labelOf(ROLE_CODE_LABELS, user.role) : '—'}
            </dd>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#0b1328]/70 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-[#94a3b8]">
              Trạng thái
            </dt>
            <dd className="mt-1 text-sm font-semibold text-[#f1f5ff]">
              {user?.status ? labelOf(ACCOUNT_STATUS_LABELS, user.status) : '—'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Link
          to={APP_CONSTANTS.ROUTES.ORDERS}
          className="galaxy-glass flex items-center gap-3 rounded-2xl p-4 transition-colors hover:border-sky-300/40"
        >
          <Package size={22} weight="duotone" className="text-sky-300" />
          <span className="text-sm font-bold text-[#f1f5ff]">Đơn hàng</span>
        </Link>
        <Link
          to={APP_CONSTANTS.ROUTES.WALLET}
          className="galaxy-glass flex items-center gap-3 rounded-2xl p-4 transition-colors hover:border-sky-300/40"
        >
          <Wallet size={22} weight="duotone" className="text-emerald-300" />
          <span className="text-sm font-bold text-[#f1f5ff]">Ví của tôi</span>
        </Link>
        <Link
          to={APP_CONSTANTS.ROUTES.FAVORITES}
          className="galaxy-glass flex items-center gap-3 rounded-2xl p-4 transition-colors hover:border-sky-300/40"
        >
          <Heart size={22} weight="duotone" className="text-rose-300" />
          <span className="text-sm font-bold text-[#f1f5ff]">Đã thích</span>
        </Link>
        <Link
          to={APP_CONSTANTS.ROUTES.TICKETS}
          className="galaxy-glass flex items-center gap-3 rounded-2xl p-4 transition-colors hover:border-sky-300/40"
        >
          <Lifebuoy size={22} weight="duotone" className="text-amber-300" />
          <span className="text-sm font-bold text-[#f1f5ff]">Hỗ trợ</span>
        </Link>
        <Link
          to={APP_CONSTANTS.ROUTES.PARTNER_API}
          className="galaxy-glass flex items-center gap-3 rounded-2xl p-4 transition-colors hover:border-sky-300/40"
        >
          <Key size={22} weight="duotone" className="text-sky-300" />
          <span className="text-sm font-bold text-[#f1f5ff]">Partner API V1</span>
        </Link>
      </section>

      <section className="galaxy-glass flex flex-col justify-between gap-4 rounded-2xl border border-rose-400/20 p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-base font-bold text-[#f1f5ff]">Bảo mật phiên đăng nhập</h2>
          <p className="mt-1 text-xs leading-relaxed text-[#94a3b8]">
            Thu hồi toàn bộ token đăng nhập trên tất cả trình duyệt và thiết bị khác, bao gồm thiết bị hiện tại.
          </p>
        </div>

        <Button
          variant="secondary"
          size="md"
          disabled={loggingOutAll}
          onClick={() => {
            setError(null);
            setConfirmOpen(true);
          }}
          className="shrink-0 border-rose-400/35 text-rose-200 hover:bg-rose-500/15"
        >
          <SignOut size={16} weight="bold" />
          Đăng xuất mọi thiết bị
        </Button>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Đăng xuất khỏi mọi thiết bị?"
        description="Tất cả phiên đăng nhập hiện có trên mọi thiết bị sẽ bị kết thúc và bạn sẽ được chuyển về trang đăng nhập."
        confirmLabel="Đăng xuất tất cả"
        loading={loggingOutAll}
        onConfirm={() => void handleConfirmLogoutAll()}
        onCancel={() => {
          if (!loggingOutAll) setConfirmOpen(false);
        }}
      />
    </PageContainer>
  );
}
