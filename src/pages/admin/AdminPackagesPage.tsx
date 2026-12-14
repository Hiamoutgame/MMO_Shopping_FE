import { useEffect, useState } from 'react';
import {
  adminCatalogApi,
  adminPackageApi,
  adminSeasonApi,
} from '../../common/apis/adminApi';
import {
  fromDateTimeLocal,
  getAdminErrorMessage,
  optionalString,
  toDateTimeLocal,
} from '../../common/libs/adminForm';
import { booleanTone } from '../../common/libs/adminStatus';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import type {
  AdminProductDto,
  Package,
  PackageProductInput,
  Season,
} from '../../common/models/admin';
import {
  AdminDetailGrid,
  AdminField,
  AdminSelectField,
  AdminTextAreaField,
} from '../../components/AdminForm/AdminForm';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

interface PackageFormState {
  name: string;
  slug: string;
  quantity: string;
  displayPrice: string;
  unitPrice: string;
  applicableRoles: string;
  seasonId: string;
  description: string;
  sortOrder: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

const emptyForm: PackageFormState = {
  name: '',
  slug: '',
  quantity: '1',
  displayPrice: '',
  unitPrice: '',
  applicableRoles: 'USER',
  seasonId: '',
  description: '',
  sortOrder: '',
  startDate: '',
  endDate: '',
  isActive: true,
};

function toForm(pkg: Package): PackageFormState {
  return {
    name: pkg.name,
    slug: pkg.slug,
    quantity: String(pkg.quantity),
    displayPrice: String(pkg.displayPrice),
    unitPrice: String(pkg.unitPrice),
    applicableRoles: pkg.applicableRoles?.join(', ') || 'USER',
    seasonId: pkg.seasonId || '',
    description: pkg.description || '',
    sortOrder: pkg.sortOrder !== undefined ? String(pkg.sortOrder) : '',
    startDate: pkg.startDate ? toDateTimeLocal(pkg.startDate) : '',
    endDate: pkg.endDate ? toDateTimeLocal(pkg.endDate) : '',
    isActive: pkg.isActive,
  };
}

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<Package[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [products, setProducts] = useState<AdminProductDto[]>([]);
  const { loading, setLoading, error, setError, reloadKey, reload } = useAdminRequestState();

  const [selected, setSelected] = useState<Package | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail' | 'products' | null>(null);
  const [form, setForm] = useState<PackageFormState>(emptyForm);
  const [pkgProducts, setPkgProducts] = useState<PackageProductInput[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [deleting, setDeleting] = useState<Package | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminPackageApi.list(),
      adminSeasonApi.list().catch(() => [] as Season[]),
      adminCatalogApi.products({ page: 1, pageSize: 100 }).catch(() => ({ items: [] as AdminProductDto[] })),
    ])
      .then(([pkgRes, seasonRes, prodRes]) => {
        if (cancelled) return;
        setPackages(Array.isArray(pkgRes) ? pkgRes : []);
        setSeasons(Array.isArray(seasonRes) ? seasonRes : []);
        setProducts(prodRes.items);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải danh sách gói sản phẩm.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey, setError, setLoading]);

  const openCreate = () => {
    setSelected(null);
    setForm(emptyForm);
    setPkgProducts(products[0] ? [{ productId: products[0].id, quantity: 1 }] : []);
    setFormError(null);
    setModalMode('create');
  };

  const openPackage = async (pkg: Package, mode: 'detail' | 'edit' | 'products') => {
    setSelected(pkg);
    setForm(toForm(pkg));
    setPkgProducts(
      pkg.products?.map((p) => ({ productId: p.productId, quantity: p.quantity })) ?? [],
    );
    setFormError(null);
    setModalMode(mode);
    try {
      const detail = await adminPackageApi.detail(pkg.id);
      setSelected(detail);
      setForm(toForm(detail));
      if (detail.products) {
        setPkgProducts(
          detail.products.map((p) => ({ productId: p.productId, quantity: p.quantity })),
        );
      }
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể tải chi tiết gói.'));
    }
  };

  const savePackage = async () => {
    if (!modalMode) return;
    setFormError(null);

    if (modalMode === 'products' && selected) {
      if (pkgProducts.length === 0 || pkgProducts.some((p) => !p.productId || p.quantity < 1)) {
        setFormError('Cần ít nhất 1 sản phẩm hợp lệ (số lượng >= 1).');
        return;
      }
      setSaving(true);
      try {
        await adminPackageApi.setProducts(selected.id, pkgProducts);
        setModalMode(null);
        reload();
      } catch (err) {
        setFormError(getAdminErrorMessage(err, 'Không thể cập nhật sản phẩm trong gói.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    const quantity = Number(form.quantity);
    if (!form.name.trim()) {
      setFormError('Vui lòng nhập tên gói.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      setFormError('Số lượng phải là số nguyên >= 1.');
      return;
    }
    if (!(Number(form.displayPrice) > 0) || !(Number(form.unitPrice) > 0)) {
      setFormError('Giá hiển thị và đơn giá phải lớn hơn 0.');
      return;
    }

    const roles = form.applicableRoles
      .split(',')
      .map((r) => r.trim())
      .filter(Boolean);
    if (roles.length === 0) {
      setFormError('Cần ít nhất 1 vai trò (VD: USER).');
      return;
    }

    setSaving(true);
    try {
      if (modalMode === 'create') {
        if (!form.slug.trim()) {
          setFormError('Vui lòng nhập slug.');
          setSaving(false);
          return;
        }
        if (pkgProducts.length === 0 || pkgProducts.some((p) => !p.productId || p.quantity < 1)) {
          setFormError('Cần chọn ít nhất 1 sản phẩm trong gói.');
          setSaving(false);
          return;
        }
        await adminPackageApi.create({
          name: form.name.trim(),
          slug: form.slug.trim(),
          quantity,
          displayPrice: form.displayPrice.trim(),
          unitPrice: form.unitPrice.trim(),
          applicableRoles: roles,
          products: pkgProducts,
          seasonId: optionalString(form.seasonId),
          description: optionalString(form.description),
          sortOrder: form.sortOrder.trim() !== '' ? Number(form.sortOrder) : undefined,
          startDate: fromDateTimeLocal(form.startDate),
          endDate: fromDateTimeLocal(form.endDate),
        });
      } else if (modalMode === 'edit' && selected) {
        // PATCH không gửi slug, seasonId, products.
        await adminPackageApi.update(selected.id, {
          name: form.name.trim(),
          quantity,
          displayPrice: form.displayPrice.trim(),
          unitPrice: form.unitPrice.trim(),
          applicableRoles: roles,
          description: optionalString(form.description),
          sortOrder: form.sortOrder.trim() !== '' ? Number(form.sortOrder) : undefined,
          startDate: fromDateTimeLocal(form.startDate),
          endDate: fromDateTimeLocal(form.endDate),
          isActive: form.isActive,
        });
      }
      setModalMode(null);
      reload();
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể lưu gói sản phẩm.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (pkg: Package, action: 'activate' | 'deactivate') => {
    setBusyId(pkg.id);
    setError(null);
    try {
      await adminPackageApi[action](pkg.id);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể đổi trạng thái gói.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminPackageApi.remove(deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa gói sản phẩm.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Gói sản phẩm</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Quản lý gói combo và danh sách sản phẩm trong gói.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Tạo gói mới
        </Button>
      </header>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : packages.length === 0 ? (
        <AdminEmpty title="Chưa có gói sản phẩm nào" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[920px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Tên / Đường dẫn</th>
                <th className="px-4 py-3 font-semibold">Số lượng</th>
                <th className="px-4 py-3 text-right font-semibold">Giá hiển thị</th>
                <th className="px-4 py-3 text-right font-semibold">Đơn giá</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {packages.map((pkg) => (
                <tr key={pkg.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#DCE4F8]">{pkg.name}</div>
                    <div className="font-mono text-[11px] text-[#566079]">{pkg.slug}</div>
                  </td>
                  <td className="px-4 py-3 font-mono text-[#DCE4F8]">{pkg.quantity}</td>
                  <td className="px-4 py-3 text-right font-mono text-[#94A3B8]">
                    {formatCurrency(pkg.displayPrice)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">
                    {formatCurrency(pkg.unitPrice)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={booleanTone(pkg.isActive)}
                      label={pkg.isActive ? 'Đang bật' : 'Đang tắt'}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2.5">
                      {pkg.isActive ? (
                        <button
                          type="button"
                          disabled={busyId === pkg.id}
                          onClick={() => void toggleActive(pkg, 'deactivate')}
                          className="text-[12px] font-bold text-amber-300 hover:underline disabled:opacity-50 cursor-pointer"
                        >
                          Tắt
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === pkg.id}
                          onClick={() => void toggleActive(pkg, 'activate')}
                          className="text-[12px] font-bold text-[#0EA5FF] hover:underline disabled:opacity-50 cursor-pointer"
                        >
                          Bật
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void openPackage(pkg, 'products')}
                        className="text-[12px] font-bold text-purple-300 hover:underline cursor-pointer"
                      >
                        Sản phẩm
                      </button>
                      <button
                        type="button"
                        onClick={() => void openPackage(pkg, 'detail')}
                        className="text-[12px] font-bold text-[#DCE4F8] hover:underline cursor-pointer"
                      >
                        Xem
                      </button>
                      <button
                        type="button"
                        onClick={() => void openPackage(pkg, 'edit')}
                        className="text-[12px] font-bold text-[#35FFB1] hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(pkg)}
                        className="text-[12px] font-bold text-[#FF5C5C] hover:underline cursor-pointer"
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

      <AdminModal
        open={modalMode !== null}
        title={
          modalMode === 'create'
            ? 'Tạo gói sản phẩm'
            : modalMode === 'edit'
              ? `Sửa gói: ${selected?.name}`
              : modalMode === 'products'
                ? `Thay danh sách sản phẩm trong gói: ${selected?.name}`
                : `Chi tiết gói: ${selected?.name}`
        }
        onClose={() => {
          if (!saving) setModalMode(null);
        }}
        footer={
          modalMode === 'detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalMode(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void savePackage()} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {formError && (
          <p role="alert" className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">
            {formError}
          </p>
        )}

        {modalMode === 'detail' && selected ? (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: selected.id },
              { label: 'Tên', value: selected.name },
              { label: 'Đường dẫn (slug)', value: selected.slug },
              { label: 'ID mùa / sự kiện', value: selected.seasonId },
              { label: 'Số lượng', value: selected.quantity },
              { label: 'Giá hiển thị', value: formatCurrency(selected.displayPrice) },
              { label: 'Đơn giá', value: formatCurrency(selected.unitPrice) },
              { label: 'Đang bật', value: selected.isActive ? 'Có' : 'Không' },
              { label: 'Bắt đầu', value: selected.startDate ? formatDateTime(selected.startDate) : null },
              { label: 'Kết thúc', value: selected.endDate ? formatDateTime(selected.endDate) : null },
              { label: 'Mô tả', value: selected.description },
            ]}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {modalMode !== 'products' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <AdminField
                  label="Tên gói"
                  value={form.name}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
                {modalMode === 'create' && (
                  <>
                    <AdminField
                      label="Đường dẫn (slug)"
                      value={form.slug}
                      disabled={saving}
                      onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    />
                    <AdminSelectField
                      label="Mùa / Sự kiện (tùy chọn)"
                      value={form.seasonId}
                      disabled={saving}
                      onChange={(e) => setForm((f) => ({ ...f, seasonId: e.target.value }))}
                      options={[
                        { label: 'Không gắn mùa', value: '' },
                        ...seasons.map((s) => ({ label: s.name, value: s.id })),
                      ]}
                    />
                  </>
                )}
                <AdminField
                  label="Số lượng (>= 1)"
                  type="number"
                  min={1}
                  value={form.quantity}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
                />
                <AdminField
                  label="Giá hiển thị (chuỗi > 0)"
                  value={form.displayPrice}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, displayPrice: e.target.value }))}
                />
                <AdminField
                  label="Đơn giá (chuỗi > 0)"
                  value={form.unitPrice}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, unitPrice: e.target.value }))}
                />
                <AdminField
                  label="Vai trò áp dụng (ngăn cách bằng dấu phẩy)"
                  value={form.applicableRoles}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, applicableRoles: e.target.value }))}
                />
                <AdminField
                  label="Thứ tự sắp xếp (không bắt buộc)"
                  type="number"
                  value={form.sortOrder}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
                />
                <AdminField
                  label="Bắt đầu (tùy chọn)"
                  type="datetime-local"
                  value={form.startDate}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
                <AdminField
                  label="Kết thúc (tùy chọn)"
                  type="datetime-local"
                  value={form.endDate}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
                {modalMode === 'edit' && (
                  <label className="flex items-center gap-2 pt-2 text-[13px] text-[#DCE4F8]">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      disabled={saving}
                      onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                    />
                    Đang bật
                  </label>
                )}
                <AdminTextAreaField
                  className="md:col-span-2"
                  label="Mô tả (tùy chọn)"
                  value={form.description}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
            )}

            {(modalMode === 'create' || modalMode === 'products') && (
              <div className="flex flex-col gap-2.5 rounded-xl border border-white/10 bg-[#07080D] p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">
                    Sản phẩm trong gói (cập nhật sẽ thay toàn bộ danh sách cũ)
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={saving || products.length === 0}
                    onClick={() =>
                      setPkgProducts((prev) => [
                        ...prev,
                        { productId: products[0]?.id ?? '', quantity: 1 },
                      ])
                    }
                  >
                    + Thêm SP
                  </Button>
                </div>
                {pkgProducts.length === 0 ? (
                  <p className="text-[#7F8BA5]">Chưa có sản phẩm nào được chọn.</p>
                ) : (
                  pkgProducts.map((row, idx) => (
                    <div key={`${row.productId}-${idx}`} className="flex flex-wrap items-end gap-2">
                      <AdminSelectField
                        label={`Sản phẩm #${idx + 1}`}
                        value={row.productId}
                        disabled={saving}
                        onChange={(e) =>
                          setPkgProducts((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, productId: e.target.value } : p,
                            ),
                          )
                        }
                        options={products.map((p) => ({ label: p.name, value: p.id }))}
                        className="min-w-52 flex-1"
                      />
                      <AdminField
                        label="SL"
                        type="number"
                        min={1}
                        value={String(row.quantity)}
                        disabled={saving}
                        onChange={(e) =>
                          setPkgProducts((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, quantity: Number(e.target.value) || 1 } : p,
                            ),
                          )
                        }
                        className="w-24"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        onClick={() =>
                          setPkgProducts((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        Xóa
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={deleting !== null}
        title="Xóa gói sản phẩm"
        description={`Xác nhận xóa gói "${deleting?.name}"?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
