import { useEffect, useState } from 'react';
import { adminCatalogApi, adminInventoryApi } from '../../common/apis/adminApi';
import type {
  AdminInventoryItemDto,
  AdminInventoryQuery,
  AdminProductDto,
  CreateInventoryItemRequest,
  InventoryPublicMetadata,
  InventoryStatus,
  UpdateInventoryItemRequest,
} from '../../common/models/admin';
import {
  getAdminErrorMessage,
  parseJsonRecord,
  stringifyJson,
} from '../../common/libs/adminForm';
import { formatDateTime } from '../../common/libs/formatter';
import { inventoryStatusTone } from '../../common/libs/adminStatus';
import { INVENTORY_STATUS_LABELS, labelOf } from '../../common/libs/labels';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { Pagination } from '../../components/Pagination/Pagination';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import {
  AdminDetailGrid,
  AdminField,
  AdminSelectField,
  AdminTextAreaField,
} from '../../components/AdminForm/AdminForm';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;
const INVENTORY_STATUSES: InventoryStatus[] = ['AVAILABLE', 'RESERVED', 'SOLD', 'VOID'];

interface InventoryFormState {
  productId: string;
  productVariantId: string;
  status: InventoryStatus;
  username: string;
  password: string;
  twoFactor: string;
  recoveryEmail: string;
  useRawPayload: boolean;
  payload: string;
  followerCount: string;
  videoCount: string;
  niche: string;
  metadata: string;
}

const emptyForm: InventoryFormState = {
  productId: '',
  productVariantId: '',
  status: 'AVAILABLE',
  username: '',
  password: '',
  twoFactor: '',
  recoveryEmail: '',
  useRawPayload: false,
  payload: '',
  followerCount: '',
  videoCount: '',
  niche: '',
  metadata: '',
};

function findOwnerProductId(variantId: string, products: AdminProductDto[]): string {
  const found = products.find((product) =>
    product.variants.some((variant) => variant.id === variantId),
  );
  return found?.id ?? '';
}

function itemToForm(
  item: AdminInventoryItemDto,
  products: AdminProductDto[],
): InventoryFormState {
  return {
    productId: findOwnerProductId(item.productVariantId, products),
    productVariantId: item.productVariantId,
    status: item.status,
    username: '',
    password: '',
    twoFactor: '',
    recoveryEmail: '',
    useRawPayload: false,
    payload: '',
    followerCount: String(item.publicMetadata.followerCount ?? ''),
    videoCount: String(item.publicMetadata.videoCount ?? ''),
    niche: item.publicMetadata.niche ?? '',
    metadata: stringifyJson(item.metadata),
  };
}

function toPublicMetadata(form: InventoryFormState): InventoryPublicMetadata {
  const niche = form.niche.trim();
  if (!/^\d+$/.test(form.followerCount) || !/^\d+$/.test(form.videoCount) || !niche) {
    throw new Error('Vui lòng nhập đầy đủ số người theo dõi, số video và chủ đề kênh.');
  }
  if (niche.length > 100) {
    throw new Error('Chủ đề kênh tối đa 100 ký tự.');
  }
  return { followerCount: Number(form.followerCount), videoCount: Number(form.videoCount), niche };
}

function buildCredentialPayload(
  form: InventoryFormState,
  required: boolean,
): Record<string, unknown> | undefined {
  if (form.useRawPayload) {
    const raw = parseJsonRecord(form.payload, 'Payload tài khoản');
    if (required && !raw) {
      throw new Error('Vui lòng nhập payload JSON tài khoản.');
    }
    return raw;
  }

  const username = form.username.trim();
  const password = form.password;
  const twoFactor = form.twoFactor.trim();
  const recoveryEmail = form.recoveryEmail.trim();
  const hasAny = Boolean(username || password.trim() || twoFactor || recoveryEmail);

  if (required) {
    if (!username || !password.trim()) {
      throw new Error('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
    }
  } else {
    if (!hasAny) return undefined;
    if (!username || !password.trim()) {
      throw new Error('Khi cập nhật thông tin đăng nhập, vui lòng nhập cả tên đăng nhập và mật khẩu.');
    }
  }

  const payload: Record<string, unknown> = { username, password };
  if (twoFactor) payload.twoFactor = twoFactor;
  if (recoveryEmail) payload.recoveryEmail = recoveryEmail;
  return payload;
}

function toCreatePayload(form: InventoryFormState): CreateInventoryItemRequest {
  const productVariantId = form.productVariantId.trim();
  if (!productVariantId) {
    throw new Error('Vui lòng chọn sản phẩm và phân loại.');
  }
  const payload = buildCredentialPayload(form, true);
  if (!payload) {
    throw new Error('Vui lòng nhập thông tin tài khoản.');
  }
  return {
    productVariantId,
    payload,
    publicMetadata: toPublicMetadata(form),
    metadata: parseJsonRecord(form.metadata, 'Dữ liệu bổ sung'),
  };
}

function toUpdatePayload(form: InventoryFormState): UpdateInventoryItemRequest {
  return {
    productVariantId: form.productVariantId.trim() || undefined,
    status: form.status,
    payload: buildCredentialPayload(form, false),
    publicMetadata: toPublicMetadata(form),
    metadata: parseJsonRecord(form.metadata, 'Dữ liệu bổ sung'),
  };
}

export default function AdminInventoryPage() {
  const [items, setItems] = useState<AdminInventoryItemDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<InventoryStatus | ''>('');
  const [variantFilter, setVariantFilter] = useState('');
  const [appliedVariantFilter, setAppliedVariantFilter] = useState('');
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<AdminInventoryItemDto | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [form, setForm] = useState<InventoryFormState>(emptyForm);
  const [modalError, setModalError] = useState<string | null>(null);
  const [productOptions, setProductOptions] = useState<AdminProductDto[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void adminCatalogApi
      .products({ page: 1, pageSize: 100 })
      .then((res) => {
        if (!cancelled) setProductOptions(res.items);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const query: AdminInventoryQuery = { page, pageSize: PAGE_SIZE };
    if (statusFilter) query.status = statusFilter;
    if (appliedVariantFilter) query.productVariantId = appliedVariantFilter;

    adminInventoryApi
      .items(query)
      .then((res) => {
        if (!cancelled) {
          setItems(res.items);
          setTotalPages(res.totalPages);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải kho hàng.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [appliedVariantFilter, page, reloadKey, setError, setLoading, statusFilter]);

  const applyFilters = () => {
    beginRequest();
    setPage(1);
    setAppliedVariantFilter(variantFilter.trim());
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
    const defaultProduct = productOptions[0];
    setForm({
      ...emptyForm,
      productId: defaultProduct?.id ?? '',
      productVariantId: defaultProduct?.variants[0]?.id ?? '',
    });
    setModalMode('create');
  };

  const openItem = async (item: AdminInventoryItemDto, mode: 'detail' | 'edit') => {
    setSelected(item);
    setModalError(null);
    setForm(itemToForm(item, productOptions));
    setModalMode(mode);
    try {
      const detail = await adminInventoryApi.item(item.id);
      setSelected(detail);
      setForm(itemToForm(detail, productOptions));
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể tải chi tiết mục kho.'));
    }
  };

  const saveItem = async () => {
    setSaving(true);
    setModalError(null);
    try {
      if (modalMode === 'create') {
        await adminInventoryApi.create(toCreatePayload(form));
      } else if (modalMode === 'edit' && selected) {
        await adminInventoryApi.update(selected.id, toUpdatePayload(form));
      }
      setModalMode(null);
      reload();
    } catch (err) {
      setModalError(getAdminErrorMessage(err, 'Không thể lưu mục kho.'));
    } finally {
      setSaving(false);
    }
  };

  const selectedProduct = productOptions.find((product) => product.id === form.productId) ?? null;
  const availableVariants = selectedProduct?.variants ?? [];
  const productSelectOptions = [
    { label: 'Chọn sản phẩm', value: '' },
    ...productOptions.map((product) => ({
      label: product.name,
      value: product.id,
    })),
  ];
  const variantSelectOptions = [
    { label: 'Chọn phân loại', value: '' },
    ...availableVariants.map((variant) => ({
      label: `${variant.name} (${variant.sku})`,
      value: variant.id,
    })),
    ...(form.productVariantId && !availableVariants.some((v) => v.id === form.productVariantId)
      ? [{ label: `Phân loại hiện tại (${form.productVariantId.slice(0, 8)}...)`, value: form.productVariantId }]
      : []),
  ];

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Kho hàng</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Quản lý danh sách, chi tiết, thêm mới và cập nhật tài khoản trong kho.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Thêm vào kho
        </Button>
      </header>

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-3">
        <AdminField
          label="ID phân loại"
          value={variantFilter}
          onChange={(e) => setVariantFilter(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
        />
        <AdminSelectField
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as InventoryStatus | '')}
          options={[
            { label: 'Tất cả trạng thái', value: '' },
            ...INVENTORY_STATUSES.map((status) => ({ label: labelOf(INVENTORY_STATUS_LABELS, status), value: status })),
          ]}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={applyFilters} className="h-9 w-full">
            Áp dụng
          </Button>
        </div>
      </section>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : items.length === 0 ? (
        <AdminEmpty title="Chưa có mục kho nào" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">ID phân loại</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold">Sản phẩm trong đơn</th>
                <th className="px-4 py-3 font-semibold">Ngày bán</th>
                <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-mono text-[11px] text-[#94A3B8]">{item.id}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#94A3B8]">
                    {item.productVariantId}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      tone={inventoryStatusTone(item.status)}
                      label={labelOf(INVENTORY_STATUS_LABELS, item.status)}
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-[#94A3B8]">
                    {item.orderItemId || '-'}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {item.soldAt ? formatDateTime(item.soldAt) : '-'}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(item.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-3">
                      <button type="button" onClick={() => void openItem(item, 'detail')} className="text-[12px] font-bold text-[#0EA5FF] hover:underline">
                        Xem
                      </button>
                      <button type="button" onClick={() => void openItem(item, 'edit')} className="text-[12px] font-bold text-[#35FFB1] hover:underline">
                        Sửa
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
        title={modalMode === 'create' ? 'Thêm vào kho' : modalMode === 'edit' ? 'Sửa mục kho' : 'Chi tiết mục kho'}
        onClose={() => setModalMode(null)}
        footer={
          modalMode === 'detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalMode(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveItem()} disabled={saving}>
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
              { label: 'ID phân loại', value: selected.productVariantId },
              { label: 'Trạng thái', value: labelOf(INVENTORY_STATUS_LABELS, selected.status) },
              { label: 'ID sản phẩm trong đơn', value: selected.orderItemId },
              { label: 'Giữ chỗ đến', value: selected.reservedUntil ? formatDateTime(selected.reservedUntil) : null },
              { label: 'Ngày bán', value: selected.soldAt ? formatDateTime(selected.soldAt) : null },
              { label: 'Thông tin công khai', value: stringifyJson(selected.publicMetadata) },
              { label: 'Dữ liệu bổ sung', value: stringifyJson(selected.metadata) },
              { label: 'Cập nhật lúc', value: formatDateTime(selected.updatedAt) },
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {modalError && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200 md:col-span-2">
                {modalError}
              </div>
            )}

            <AdminSelectField
              label="Sản phẩm"
              value={form.productId}
              onChange={(e) => {
                const nextProductId = e.target.value;
                const nextProduct = productOptions.find((p) => p.id === nextProductId);
                setForm((current) => ({
                  ...current,
                  productId: nextProductId,
                  productVariantId: nextProduct?.variants[0]?.id ?? '',
                }));
              }}
              options={productSelectOptions}
            />

            <AdminSelectField
              label="Phân loại"
              value={form.productVariantId}
              onChange={(e) => setForm((current) => ({ ...current, productVariantId: e.target.value }))}
              options={variantSelectOptions}
            />

            {modalMode === 'edit' && (
              <AdminSelectField
                className="md:col-span-2"
                label="Trạng thái"
                value={form.status}
                onChange={(e) => setForm((current) => ({ ...current, status: e.target.value as InventoryStatus }))}
                options={INVENTORY_STATUSES.map((status) => ({ label: labelOf(INVENTORY_STATUS_LABELS, status), value: status }))}
              />
            )}

            <AdminField
              label="Số người theo dõi"
              type="number"
              min={0}
              value={form.followerCount}
              onChange={(e) => setForm((current) => ({ ...current, followerCount: e.target.value }))}
            />
            <AdminField
              label="Số video"
              type="number"
              min={0}
              value={form.videoCount}
              onChange={(e) => setForm((current) => ({ ...current, videoCount: e.target.value }))}
            />
            <AdminField
              className="md:col-span-2"
              label="Chủ đề kênh"
              maxLength={100}
              value={form.niche}
              onChange={(e) => setForm((current) => ({ ...current, niche: e.target.value }))}
            />

            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#070B14] p-4 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                    Thông tin đăng nhập bàn giao
                  </span>
                  {modalMode === 'edit' && (
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      Để trống nếu không muốn thay đổi thông tin đăng nhập.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm((current) => ({ ...current, useRawPayload: !current.useRawPayload }))
                  }
                  className="cursor-pointer rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20"
                >
                  {form.useRawPayload ? 'Dùng biểu mẫu chuẩn' : 'Nâng cao'}
                </button>
              </div>

              {form.useRawPayload ? (
                <AdminTextAreaField
                  label={modalMode === 'create' ? 'Payload tài khoản (JSON)' : 'Payload tài khoản (JSON, để trống nếu không đổi)'}
                  placeholder='{"username": "...", "password": "..."}'
                  value={form.payload}
                  onChange={(e) => setForm((current) => ({ ...current, payload: e.target.value }))}
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <AdminField
                    label="Tên đăng nhập / ID"
                    placeholder={modalMode === 'edit' ? 'Để trống nếu không đổi' : 'Nhập tên đăng nhập'}
                    value={form.username}
                    onChange={(e) => setForm((current) => ({ ...current, username: e.target.value }))}
                  />
                  <AdminField
                    label="Mật khẩu"
                    type="password"
                    autoComplete="new-password"
                    placeholder={modalMode === 'edit' ? 'Để trống nếu không đổi' : 'Nhập mật khẩu'}
                    value={form.password}
                    onChange={(e) => setForm((current) => ({ ...current, password: e.target.value }))}
                  />
                  <AdminField
                    label="Mã 2FA / Khóa bảo mật (tùy chọn)"
                    placeholder="Không bắt buộc"
                    value={form.twoFactor}
                    onChange={(e) => setForm((current) => ({ ...current, twoFactor: e.target.value }))}
                  />
                  <AdminField
                    label="Email khôi phục (tùy chọn)"
                    type="email"
                    placeholder="Không bắt buộc"
                    value={form.recoveryEmail}
                    onChange={(e) => setForm((current) => ({ ...current, recoveryEmail: e.target.value }))}
                  />
                </div>
              )}
            </div>

            <AdminTextAreaField
              className="md:col-span-2"
              label="Dữ liệu bổ sung (JSON, không bắt buộc)"
              value={form.metadata}
              onChange={(e) => setForm((current) => ({ ...current, metadata: e.target.value }))}
            />
          </div>
        )}
      </AdminModal>
    </div>
  );
}
