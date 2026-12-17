import { useEffect, useState } from 'react';
import { adminFinanceApi, adminIdentityApi } from '../../common/apis/adminApi';
import type {
  AccountStatus,
  AdminAccountDto,
  AdminAccountQuery,
  AdminLedger,
  AdminRoleDto,
  CreateAccountRequest,
  UpdateAccountRequest,
} from '../../common/models/admin';
import { getAdminErrorMessage, optionalString } from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import { accountStatusTone } from '../../common/libs/adminStatus';
import { ACCOUNT_STATUS_LABELS, labelOf, ROLE_CODE_LABELS } from '../../common/libs/labels';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { Pagination } from '../../components/Pagination/Pagination';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import {
  AdminDetailGrid,
  AdminField,
  AdminSelectField,
} from '../../components/AdminForm/AdminForm';
import { ShortId } from '../../components/ShortId/ShortId';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;
const ACCOUNT_STATUSES: AccountStatus[] = ['ACTIVE', 'INACTIVE', 'SUSPENDED'];

interface AccountFormState {
  email: string;
  password: string;
  roleCode: string;
  displayName: string;
  phone: string;
  status: AccountStatus;
}

const emptyForm: AccountFormState = {
  email: '',
  password: '',
  roleCode: 'USER',
  displayName: '',
  phone: '',
  status: 'ACTIVE',
};

function toForm(account: AdminAccountDto): AccountFormState {
  return {
    email: account.email,
    password: '',
    roleCode: account.role?.code || 'USER',
    displayName: account.name || '',
    phone: account.phone || '',
    status: account.status,
  };
}

function toCreatePayload(form: AccountFormState): CreateAccountRequest {
  return {
    email: form.email.trim(),
    password: form.password,
    roleCode: form.roleCode,
    displayName: optionalString(form.displayName),
    phone: optionalString(form.phone),
    status: form.status,
  };
}

function toUpdatePayload(form: AccountFormState): UpdateAccountRequest {
  return {
    email: optionalString(form.email),
    password: optionalString(form.password),
    roleCode: optionalString(form.roleCode),
    displayName: optionalString(form.displayName),
    phone: optionalString(form.phone),
    status: form.status,
  };
}

export default function AdminAccountsPage() {
  const [accounts, setAccounts] = useState<AdminAccountDto[]>([]);
  const [roles, setRoles] = useState<AdminRoleDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<AccountStatus | ''>('');
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<AdminAccountDto | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [form, setForm] = useState<AccountFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminAccountDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Điều chỉnh ví (API 4)
  const [adjusting, setAdjusting] = useState<AdminAccountDto | null>(null);
  const [adjustDirection, setAdjustDirection] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustIdempotencyKey, setAdjustIdempotencyKey] = useState('');
  const [adjustConfirmOpen, setAdjustConfirmOpen] = useState(false);
  const [adjustSaving, setAdjustSaving] = useState(false);
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [adjustResult, setAdjustResult] = useState<AdminLedger | null>(null);

  // Thu hồi phiên (API 5)
  const [revoking, setRevoking] = useState<AdminAccountDto | null>(null);
  const [revokeLoading, setRevokeLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void adminIdentityApi.roles().then((res) => {
      if (!cancelled) setRoles(res.roles);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const query: AdminAccountQuery = { page, pageSize: PAGE_SIZE };
    if (appliedSearch) query.search = appliedSearch;
    if (roleFilter) query.role = roleFilter;
    if (statusFilter) query.status = statusFilter;

    adminIdentityApi
      .accounts(query)
      .then((res) => {
        if (!cancelled) {
          setAccounts(res.items);
          setTotalPages(res.totalPages);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải danh sách tài khoản.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appliedSearch, page, reloadKey, roleFilter, setError, setLoading, statusFilter]);

  const applyFilters = () => {
    beginRequest();
    setPage(1);
    setAppliedSearch(search.trim());
    reload();
  };

  const changePage = (nextPage: number) => {
    if (nextPage === page) return;
    beginRequest();
    setPage(nextPage);
  };

  const openCreate = () => {
    setSelected(null);
    setModalError(null);
    setForm(emptyForm);
    setModalMode('create');
  };

  const openAccount = async (account: AdminAccountDto, mode: 'detail' | 'edit') => {
    setModalMode(mode);
    setModalError(null);
    setSelected(account);
    setForm(toForm(account));
    try {
      const res = await adminIdentityApi.account(account.id);
      setSelected(res.account);
      setForm(toForm(res.account));
    } catch (err) {
      setModalError(getAdminErrorMessage(err, 'Không thể tải chi tiết tài khoản.'));
    }
  };

  const saveAccount = async () => {
    setSaving(true);
    setModalError(null);
    try {
      if (modalMode === 'create') {
        await adminIdentityApi.createAccount(toCreatePayload(form));
      } else if (modalMode === 'edit' && selected) {
        await adminIdentityApi.updateAccount(selected.id, toUpdatePayload(form));
      }
      setModalMode(null);
      reload();
    } catch (err) {
      setModalError(getAdminErrorMessage(err, 'Không thể lưu tài khoản.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminIdentityApi.deleteAccount(deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa tài khoản.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  const openBalanceAdjust = (account: AdminAccountDto) => {
    setAdjusting(account);
    setAdjustDirection('CREDIT');
    setAdjustAmount('');
    setAdjustReason('');
    setAdjustIdempotencyKey(crypto.randomUUID());
    setAdjustConfirmOpen(false);
    setAdjustError(null);
    setAdjustResult(null);
  };

  const parsedAmount = adjustAmount.trim();
  const amountValid = /^\d+(\.\d{1,4})?$/.test(parsedAmount) && Number(parsedAmount) > 0;
  const reasonValid = adjustReason.trim().length >= 5 && adjustReason.trim().length <= 500;
  const adjustFormValid = amountValid && reasonValid;

  const submitBalanceAdjust = async () => {
    if (!adjusting || !adjustFormValid) return;
    setAdjustSaving(true);
    setAdjustError(null);
    try {
      const res = await adminFinanceApi.adjustBalance(
        adjusting.id,
        {
          direction: adjustDirection,
          amount: parsedAmount,
          reason: adjustReason.trim(),
        },
        adjustIdempotencyKey,
      );
      setAdjustResult(res.walletTransaction);
      setAdjustConfirmOpen(false);
    } catch (err) {
      setAdjustError(getAdminErrorMessage(err, 'Không thể điều chỉnh số dư ví.'));
    } finally {
      setAdjustSaving(false);
    }
  };

  const confirmRevokeSessions = async () => {
    if (!revoking) return;
    setRevokeLoading(true);
    setError(null);
    try {
      const res = await adminIdentityApi.revokeSessions(revoking.id);
      setNotice(`Đã thu hồi ${res.revokedCount} phiên đăng nhập của ${revoking.email}.`);
      setRevoking(null);
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể thu hồi phiên đăng nhập.'));
    } finally {
      setRevokeLoading(false);
    }
  };

  const roleOptions = [
    { label: 'Tất cả vai trò', value: '' },
    ...roles.map((role) => ({ label: labelOf(ROLE_CODE_LABELS, role.code), value: role.code })),
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Tài khoản</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Quản lý danh sách, vai trò, tạo mới, cập nhật và khóa mềm tài khoản.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Tạo tài khoản
        </Button>
      </header>

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-4">
        <AdminField
          label="Tìm kiếm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
          placeholder="Email hoặc tên"
        />
        <AdminSelectField
          label="Vai trò"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          options={roleOptions}
        />
        <AdminSelectField
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as AccountStatus | '')}
          options={[
            { label: 'Tất cả trạng thái', value: '' },
            ...ACCOUNT_STATUSES.map((status) => ({ label: labelOf(ACCOUNT_STATUS_LABELS, status), value: status })),
          ]}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={applyFilters} className="h-9 w-full">
            Áp dụng
          </Button>
        </div>
      </section>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-200">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : accounts.length === 0 ? (
        <AdminEmpty title="Chưa có tài khoản" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[920px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Tên</th>
                <th className="px-4 py-3 font-semibold">Vai trò</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold">Đăng nhập gần nhất</th>
                <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {accounts.map((account) => (
                <tr key={account.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                    <ShortId value={account.id} />
                  </td>
                  <td className="px-4 py-3 text-[#DCE4F8]">{account.email}</td>
                  <td className="px-4 py-3 text-[#DCE4F8]">{account.name || '-'}</td>
                  <td className="px-4 py-3 text-[#DCE4F8]">
                    {account.role?.code ? labelOf(ROLE_CODE_LABELS, account.role.code) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={accountStatusTone(account.status)}
                      label={labelOf(ACCOUNT_STATUS_LABELS, account.status)}
                    />
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {account.lastLoginAt ? formatDateTime(account.lastLoginAt) : '-'}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(account.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => openBalanceAdjust(account)}
                        className="text-[12px] font-bold text-amber-300 hover:underline cursor-pointer"
                      >
                        Số dư
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevoking(account)}
                        className="text-[12px] font-bold text-purple-300 hover:underline cursor-pointer"
                      >
                        Thu hồi phiên
                      </button>
                      <button
                        type="button"
                        onClick={() => void openAccount(account, 'detail')}
                        className="text-[12px] font-bold text-[#0EA5FF] hover:underline"
                      >
                        Xem
                      </button>
                      <button
                        type="button"
                        onClick={() => void openAccount(account, 'edit')}
                        className="text-[12px] font-bold text-[#35FFB1] hover:underline"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(account)}
                        className="text-[12px] font-bold text-[#FF5C5C] hover:underline"
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={changePage} />

      <AdminModal
        open={modalMode !== null}
        title={modalMode === 'create' ? 'Tạo tài khoản' : modalMode === 'edit' ? 'Sửa tài khoản' : 'Chi tiết tài khoản'}
        onClose={() => {
          setModalMode(null);
          setModalError(null);
        }}
        footer={
          modalMode === 'detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalMode(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveAccount()} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {modalError && (
          <p role="alert" className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">
            {modalError}
          </p>
        )}
        {modalMode === 'detail' && selected ? (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: <ShortId value={selected.id} /> },
              { label: 'Email', value: selected.email },
              { label: 'Tên', value: selected.name },
              { label: 'Số điện thoại', value: selected.phone },
              { label: 'Vai trò', value: selected.role?.code ? labelOf(ROLE_CODE_LABELS, selected.role.code) : null },
              { label: 'Trạng thái', value: labelOf(ACCOUNT_STATUS_LABELS, selected.status) },
              { label: 'Đăng nhập gần nhất', value: selected.lastLoginAt ? formatDateTime(selected.lastLoginAt) : null },
              { label: 'Cập nhật lúc', value: formatDateTime(selected.updatedAt) },
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AdminField
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((current) => ({ ...current, email: e.target.value }))}
            />
            <AdminField
              label={modalMode === 'create' ? 'Mật khẩu' : 'Mật khẩu mới'}
              type="password"
              value={form.password}
              onChange={(e) => setForm((current) => ({ ...current, password: e.target.value }))}
              placeholder={modalMode === 'edit' ? 'Để trống nếu không đổi' : undefined}
            />
            <AdminSelectField
              label="Vai trò"
              value={form.roleCode}
              onChange={(e) => setForm((current) => ({ ...current, roleCode: e.target.value }))}
              options={roles.map((role) => ({ label: labelOf(ROLE_CODE_LABELS, role.code), value: role.code }))}
            />
            <AdminSelectField
              label="Trạng thái"
              value={form.status}
              onChange={(e) => setForm((current) => ({ ...current, status: e.target.value as AccountStatus }))}
              options={ACCOUNT_STATUSES.map((status) => ({ label: labelOf(ACCOUNT_STATUS_LABELS, status), value: status }))}
            />
            <AdminField
              label="Tên hiển thị"
              value={form.displayName}
              onChange={(e) => setForm((current) => ({ ...current, displayName: e.target.value }))}
            />
            <AdminField
              label="Số điện thoại"
              value={form.phone}
              onChange={(e) => setForm((current) => ({ ...current, phone: e.target.value }))}
            />
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={deleting !== null}
        title="Xóa tài khoản"
        description={`Xác nhận khóa mềm tài khoản ${deleting?.email}?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />

      <ConfirmDialog
        open={revoking !== null}
        title="Thu hồi mọi phiên đăng nhập"
        description={`Đăng xuất toàn bộ thiết bị của ${revoking?.email}? Nếu chọn chính tài khoản admin đang dùng, phiên hiện tại cũng sẽ bị thu hồi ngay.`}
        confirmLabel="Thu hồi phiên"
        danger
        loading={revokeLoading}
        onConfirm={() => void confirmRevokeSessions()}
        onCancel={() => setRevoking(null)}
      />

      <AdminModal
        open={adjusting !== null}
        title="Điều chỉnh số dư ví khách"
        description={adjusting ? `Tài khoản: ${adjusting.email} (Idempotency-Key được giữ khi thử lại)` : undefined}
        onClose={() => {
          if (!adjustSaving) setAdjusting(null);
        }}
        footer={
          adjustResult ? (
            <Button size="sm" onClick={() => setAdjusting(null)}>
              Đóng
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAdjusting(null)}
                disabled={adjustSaving}
              >
                Hủy
              </Button>
              {!adjustConfirmOpen ? (
                <Button
                  size="sm"
                  onClick={() => setAdjustConfirmOpen(true)}
                  disabled={!adjustFormValid || adjustSaving}
                >
                  Tiếp tục xác nhận
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => void submitBalanceAdjust()}
                  disabled={!adjustFormValid || adjustSaving}
                >
                  {adjustSaving ? 'Đang xử lý...' : 'Xác nhận lưu'}
                </Button>
              )}
            </>
          )
        }
      >
        {adjustResult ? (
          <div className="flex flex-col gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-[13px] text-emerald-100">
            <div className="font-bold text-emerald-300">
              Đã ghi nhận giao dịch {adjustResult.type === 'CREDIT' ? 'Cộng (+)' : 'Trừ (-)'}{' '}
              {formatCurrency(adjustResult.amount)}
            </div>
            <div>Số dư trước: {formatCurrency(adjustResult.balanceBefore)}</div>
            <div className="text-base font-extrabold text-white">
              Số dư sau: {formatCurrency(adjustResult.balanceAfter)}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {adjustError && (
              <p role="alert" className="text-[13px] font-semibold text-[#FF5C5C]">
                {adjustError}
              </p>
            )}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <AdminSelectField
                label="Loại điều chỉnh"
                value={adjustDirection}
                disabled={adjustSaving}
                onChange={(e) => {
                  setAdjustDirection(e.target.value as 'CREDIT' | 'DEBIT');
                  setAdjustConfirmOpen(false);
                }}
                options={[
                  { label: 'Cộng tiền', value: 'CREDIT' },
                  { label: 'Trừ tiền', value: 'DEBIT' },
                ]}
              />
              <AdminField
                label="Số tiền (chuỗi VND, tối đa 4 thập phân)"
                value={adjustAmount}
                disabled={adjustSaving}
                inputMode="decimal"
                placeholder="50000"
                onChange={(e) => {
                  setAdjustAmount(e.target.value);
                  setAdjustConfirmOpen(false);
                }}
              />
            </div>
            <AdminField
              label="Lý do (5-500 ký tự)"
              value={adjustReason}
              disabled={adjustSaving}
              maxLength={500}
              placeholder="Ví dụ: Bù tiền giao dịch nạp lỗi..."
              onChange={(e) => {
                setAdjustReason(e.target.value);
                setAdjustConfirmOpen(false);
              }}
            />
            {adjustConfirmOpen && adjusting && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-[13px] text-amber-100">
                Xác nhận <strong>{adjustDirection === 'CREDIT' ? 'CỘNG' : 'TRỪ'}</strong>{' '}
                <strong className="font-mono">{formatCurrency(parsedAmount)}</strong> cho tài khoản{' '}
                <strong className="font-mono">{adjusting.email}</strong>?
              </div>
            )}
          </div>
        )}
      </AdminModal>
    </div>
  );
}
