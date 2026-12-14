import { useEffect, useState } from 'react';
import { adminCommerceApi } from '../../common/apis/adminApi';
import type {
  AdminVoucherDto,
  CreateVoucherRequest,
  DiscountType,
  UpdateVoucherRequest,
} from '../../common/models/admin';
import {
  fromDateTimeLocal,
  getAdminErrorMessage,
  optionalString,
  toDateTimeLocal,
} from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import { booleanTone } from '../../common/libs/adminStatus';
import { DISCOUNT_TYPE_LABELS, labelOf } from '../../common/libs/labels';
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
import { useAdminRequestState } from '../../hooks/useAdminRequestState';
import { AdminVoucherScopeModal } from './AdminVoucherScopeModal';

const PAGE_SIZE = 20;
const DISCOUNT_TYPES: DiscountType[] = ['PERCENTAGE', 'FIXED_AMOUNT'];

interface VoucherFormState {
  code: string;
  name: string;
  discountType: DiscountType;
  discountValue: string;
  minimumOrderAmount: string;
  maximumDiscountAmount: string;
  usageLimit: string;
  perAccountLimit: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
}

const emptyForm: VoucherFormState = {
  code: '',
  name: '',
  discountType: 'PERCENTAGE',
  discountValue: '',
  minimumOrderAmount: '',
  maximumDiscountAmount: '',
  usageLimit: '100',
  perAccountLimit: '1',
  startsAt: '',
  endsAt: '',
  isActive: true,
};

function toForm(voucher: AdminVoucherDto): VoucherFormState {
  return {
    code: voucher.code,
    name: voucher.name,
    discountType: voucher.discountType,
    discountValue: voucher.discountValue,
    minimumOrderAmount: voucher.minimumOrderAmount || '',
    maximumDiscountAmount: voucher.maximumDiscountAmount || '',
    usageLimit: String(voucher.usageLimit),
    perAccountLimit: String(voucher.perAccountLimit),
    startsAt: toDateTimeLocal(voucher.startsAt),
    endsAt: toDateTimeLocal(voucher.endsAt),
    isActive: voucher.isActive,
  };
}

function toCreatePayload(form: VoucherFormState): CreateVoucherRequest {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    discountType: form.discountType,
    discountValue: form.discountValue.trim(),
    minimumOrderAmount: optionalString(form.minimumOrderAmount),
    maximumDiscountAmount: optionalString(form.maximumDiscountAmount),
    usageLimit: Number(form.usageLimit),
    perAccountLimit: Number(form.perAccountLimit),
    startsAt: fromDateTimeLocal(form.startsAt) || form.startsAt,
    endsAt: fromDateTimeLocal(form.endsAt) || form.endsAt,
    isActive: form.isActive,
  };
}

function toUpdatePayload(form: VoucherFormState): UpdateVoucherRequest {
  return toCreatePayload(form);
}

export default function AdminVouchersPage() {
  const [vouchers, setVouchers] = useState<AdminVoucherDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<AdminVoucherDto | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [form, setForm] = useState<VoucherFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminVoucherDto | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [scopeVoucher, setScopeVoucher] = useState<AdminVoucherDto | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminCommerceApi
      .vouchers({ page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (!cancelled) {
          setVouchers(res.items);
          setTotalPages(res.totalPages);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải danh sách mã giảm giá.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, reloadKey, setError, setLoading]);

  const changePage = (nextPage: number) => {
    if (nextPage === page) return;
    beginRequest();
    setPage(nextPage);
  };

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    setModalMode('create');
  };

  const openVoucher = async (voucher: AdminVoucherDto, mode: 'detail' | 'edit') => {
    setSelected(voucher);
    setForm(toForm(voucher));
    setModalMode(mode);
    try {
      const res = await adminCommerceApi.voucher(voucher.id);
      setSelected(res.voucher);
      setForm(toForm(res.voucher));
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể tải chi tiết mã giảm giá.'));
    }
  };

  const saveVoucher = async () => {
    setSaving(true);
    try {
      if (modalMode === 'create') {
        await adminCommerceApi.createVoucher(toCreatePayload(form));
      } else if (modalMode === 'edit' && selected) {
        await adminCommerceApi.updateVoucher(selected.id, toUpdatePayload(form));
      }
      setModalMode(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể lưu mã giảm giá.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminCommerceApi.deleteVoucher(deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa mã giảm giá.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Mã giảm giá</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Quản lý danh sách, chi tiết, tạo mới, cập nhật và xóa mã giảm giá.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Tạo mã giảm giá
        </Button>
      </header>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : vouchers.length === 0 ? (
        <AdminEmpty title="Chưa có mã giảm giá" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[920px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Mã</th>
                <th className="px-4 py-3 font-semibold">Tên</th>
                <th className="px-4 py-3 font-semibold">Loại</th>
                <th className="px-4 py-3 font-semibold">Giá trị</th>
                <th className="px-4 py-3 font-semibold">Đã dùng</th>
                <th className="px-4 py-3 font-semibold">Thời gian áp dụng</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {vouchers.map((voucher) => (
                <tr key={voucher.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono text-[12px] text-[#DCE4F8]">{voucher.code}</td>
                  <td className="px-4 py-3 text-[#DCE4F8]">{voucher.name}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">{labelOf(DISCOUNT_TYPE_LABELS, voucher.discountType)}</td>
                  <td className="px-4 py-3 font-mono text-[#DCE4F8]">
                    {voucher.discountType === 'PERCENTAGE'
                      ? `${voucher.discountValue}%`
                      : formatCurrency(voucher.discountValue)}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {voucher.usedCount}/{voucher.usageLimit}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {formatDateTime(voucher.startsAt)} → {formatDateTime(voucher.endsAt)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={booleanTone(voucher.isActive)}
                      label={voucher.isActive ? 'Đang bật' : 'Đang tắt'}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => setScopeVoucher(voucher)}
                        className="text-[12px] font-bold text-amber-300 hover:underline cursor-pointer"
                      >
                        Phạm vi &amp; TK
                      </button>
                      <button type="button" onClick={() => void openVoucher(voucher, 'detail')} className="text-[12px] font-bold text-[#0EA5FF] hover:underline">
                        Xem
                      </button>
                      <button type="button" onClick={() => void openVoucher(voucher, 'edit')} className="text-[12px] font-bold text-[#35FFB1] hover:underline">
                        Sửa
                      </button>
                      <button type="button" onClick={() => setDeleting(voucher)} className="text-[12px] font-bold text-[#FF5C5C] hover:underline">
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
        title={modalMode === 'create' ? 'Tạo mã giảm giá' : modalMode === 'edit' ? 'Sửa mã giảm giá' : 'Chi tiết mã giảm giá'}
        onClose={() => setModalMode(null)}
        footer={
          modalMode === 'detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalMode(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveVoucher()} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {modalMode === 'detail' && selected ? (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: selected.id },
              { label: 'Mã', value: selected.code },
              { label: 'Tên', value: selected.name },
              { label: 'Loại', value: labelOf(DISCOUNT_TYPE_LABELS, selected.discountType) },
              { label: 'Giá trị', value: selected.discountValue },
              { label: 'Đơn tối thiểu', value: selected.minimumOrderAmount },
              { label: 'Giảm tối đa', value: selected.maximumDiscountAmount },
              { label: 'Đã dùng', value: `${selected.usedCount}/${selected.usageLimit}` },
              { label: 'Lượt mỗi tài khoản', value: selected.perAccountLimit },
              { label: 'Bắt đầu', value: formatDateTime(selected.startsAt) },
              { label: 'Kết thúc', value: formatDateTime(selected.endsAt) },
              { label: 'Đang bật', value: selected.isActive ? 'Có' : 'Không' },
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AdminField label="Mã" value={form.code} onChange={(e) => setForm((current) => ({ ...current, code: e.target.value }))} />
            <AdminField label="Tên" value={form.name} onChange={(e) => setForm((current) => ({ ...current, name: e.target.value }))} />
            <AdminSelectField label="Loại giảm" value={form.discountType} onChange={(e) => setForm((current) => ({ ...current, discountType: e.target.value as DiscountType }))} options={DISCOUNT_TYPES.map((type) => ({ label: labelOf(DISCOUNT_TYPE_LABELS, type), value: type }))} />
            <AdminField label="Mức giảm" value={form.discountValue} onChange={(e) => setForm((current) => ({ ...current, discountValue: e.target.value }))} />
            <AdminField label="Đơn tối thiểu" value={form.minimumOrderAmount} onChange={(e) => setForm((current) => ({ ...current, minimumOrderAmount: e.target.value }))} />
            <AdminField label="Giảm tối đa" value={form.maximumDiscountAmount} onChange={(e) => setForm((current) => ({ ...current, maximumDiscountAmount: e.target.value }))} />
            <AdminField label="Tổng lượt sử dụng" value={form.usageLimit} onChange={(e) => setForm((current) => ({ ...current, usageLimit: e.target.value }))} />
            <AdminField label="Lượt mỗi tài khoản" value={form.perAccountLimit} onChange={(e) => setForm((current) => ({ ...current, perAccountLimit: e.target.value }))} />
            <AdminField label="Bắt đầu" type="datetime-local" value={form.startsAt} onChange={(e) => setForm((current) => ({ ...current, startsAt: e.target.value }))} />
            <AdminField label="Kết thúc" type="datetime-local" value={form.endsAt} onChange={(e) => setForm((current) => ({ ...current, endsAt: e.target.value }))} />
            <label className="flex items-center gap-2 pt-6 text-[13px] text-[#DCE4F8]">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm((current) => ({ ...current, isActive: e.target.checked }))}
              />
              Đang bật
            </label>
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={deleting !== null}
        title="Xóa mã giảm giá"
        description={`Xác nhận xóa mã giảm giá ${deleting?.code}?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />

      {scopeVoucher && (
        <AdminVoucherScopeModal
          key={scopeVoucher.id}
          voucher={scopeVoucher}
          onClose={() => setScopeVoucher(null)}
        />
      )}
    </div>
  );
}
