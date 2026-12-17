import { ProductImages } from './ProductImages';
import { catalogApi } from '../../common/apis/catalogApi';
import { useSearchParams } from 'react-router-dom';
import AdminCatalogPage from './AdminCatalogPage';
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
import { formatCurrency, formatDateTime, formatShortId } from '../../common/libs/formatter';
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
import { InventoryBulkImportModal } from '../../components/InventoryBulkImportModal/InventoryBulkImportModal';
import { ShortId } from '../../components/ShortId/ShortId';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;
const INVENTORY_STATUSES: InventoryStatus[] = ['AVAILABLE', 'RESERVED', 'SOLD', 'VOID'];
const COST_PRICE_REGEX = /^\d+(\.\d{1,4})?$/;

interface InventoryFormState {
  productId: string;
  price: string;
  status: InventoryStatus;
  costPrice: string;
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
  price: '',
  status: 'AVAILABLE',
  costPrice: '',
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

function itemToForm(item: AdminInventoryItemDto): InventoryFormState {
  return {
    productId: item.productId,
    price: item.price ?? '',
    status: item.status,
    costPrice: item.costPrice ?? '',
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
  if (twoFactor) payload.twoFactorSecret = twoFactor;
  if (recoveryEmail) payload.recoveryEmail = recoveryEmail;
  return payload;
}

function parseDecimalPrice(raw: string, label: string, required: boolean): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) {
    if (required) {
      throw new Error(`Vui lòng nhập ${label}.`);
    }
    return undefined;
  }
  if (!COST_PRICE_REGEX.test(trimmed)) {
    throw new Error(`${label} phải là số thập phân không âm hợp lệ (VD: 120000).`);
  }
  return trimmed;
}

function toCreatePayload(form: InventoryFormState): CreateInventoryItemRequest {
  const productId = form.productId.trim();
  if (!productId) {
    throw new Error('Vui lòng chọn Kho sản phẩm.');
  }
  const price = parseDecimalPrice(form.price, 'Giá bán', true) as string;
  if (Number(price) <= 0) {
    throw new Error('Giá bán phải lớn hơn 0 để hiển thị bán trên sàn.');
  }
  const payload = buildCredentialPayload(form, true);
  if (!payload) {
    throw new Error('Vui lòng nhập thông tin tài khoản.');
  }
  const costPrice = parseDecimalPrice(form.costPrice, 'Giá vốn', false);
  return {
    productId,
    price,
    payload,
    publicMetadata: toPublicMetadata(form),
    ...(costPrice !== undefined ? { costPrice } : {}),
    metadata: parseJsonRecord(form.metadata, 'Dữ liệu bổ sung'),
  };
}

function toUpdatePayload(
  form: InventoryFormState,
  existing: AdminInventoryItemDto,
  remainingExistingImages?: string[],
): UpdateInventoryItemRequest {
  const canEditListingFields = existing.status === 'AVAILABLE' || existing.status === 'VOID';
  const costPrice = parseDecimalPrice(form.costPrice, 'Giá vốn', false);
  const price = canEditListingFields
    ? parseDecimalPrice(form.price, 'Giá bán', false)
    : undefined;

  return {
    ...(canEditListingFields ? { productId: form.productId.trim() || undefined } : {}),
    ...(price !== undefined ? { price } : {}),
    ...(canEditListingFields && remainingExistingImages !== undefined
      ? { previewImages: remainingExistingImages }
      : {}),
    status: form.status,
    payload: buildCredentialPayload(form, false),
    publicMetadata: toPublicMetadata(form),
    costPrice: costPrice ?? null,
    metadata: parseJsonRecord(form.metadata, 'Dữ liệu bổ sung'),
  };
}

export default function AdminInventoryPage() {
  const [params, setParams] = useSearchParams();
  const products = params.get('tab') === 'products';
  return (
    <div className="space-y-5">
      <div className="inline-flex rounded-xl border border-white/10 bg-slate-900 p-1 text-xs font-bold text-slate-400">
        {['Tài khoản kho', 'Kho sản phẩm'].map((label, i) => (
          <button
            key={label}
            type="button"
            aria-pressed={products === Boolean(i)}
            className="cursor-pointer rounded-lg px-4 py-2.5 hover:text-white aria-pressed:bg-sky-400/15 aria-pressed:text-sky-200"
            onClick={() => setParams(i ? { tab: 'products' } : {})}
          >
            {label}
          </button>
        ))}
      </div>
      {products ? <AdminCatalogPage /> : <InventoryItems />}
    </div>
  );
}

function InventoryItems() {
  const [previewDraft, setPreviewDraft] = useState<(File | string)[] | null>(null);
  const [items, setItems] = useState<AdminInventoryItemDto[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<InventoryStatus | ''>('');
  const [productFilter, setProductFilter] = useState('');
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<AdminInventoryItemDto | null>(null);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [form, setForm] = useState<InventoryFormState>(emptyForm);
  const [modalError, setModalError] = useState<string | null>(null);
  const [productOptions, setProductOptions] = useState<AdminProductDto[]>([]);
  const [saving, setSaving] = useState(false);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void adminCatalogApi
      .products({ page: 1, pageSize: 100 })
      .then((res) => {
        if (!cancelled) {
          setProductOptions(res.items.filter((item) => !item.slug.startsWith('buff-')));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;
    const query: AdminInventoryQuery = { page, pageSize: PAGE_SIZE };
    if (statusFilter) query.status = statusFilter;
    if (productFilter) query.productId = productFilter;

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
  }, [productFilter, page, reloadKey, setError, setLoading, statusFilter]);

  const changePage = (nextPage: number) => {
    if (nextPage === page) return;
    beginRequest();
    setPage(nextPage);
  };

  const openCreate = () => {
    setSelected(null);
    setPreviewDraft(null);
    setModalError(null);
    const defaultProduct = productOptions.find((p) => p.status === 'ACTIVE') ?? productOptions[0];
    setForm({
      ...emptyForm,
      productId: productFilter || defaultProduct?.id || '',
    });
    setModalMode('create');
  };

  const openItem = async (item: AdminInventoryItemDto, mode: 'detail' | 'edit') => {
    setSelected(item);
    setModalError(null);
    setPreviewDraft(null);
    setForm(itemToForm(item));
    setModalMode(mode);
    try {
      const detail = await adminInventoryApi.item(item.id);
      setSelected(detail);
      setForm(itemToForm(detail));
    } catch (err) {
      setModalError(getAdminErrorMessage(err, 'Không thể tải chi tiết tài khoản kho.'));
    }
  };

  const saveItem = async () => {
    setSaving(true);
    setModalError(null);
    let createdOrUpdatedId: string | null = null;
    try {
      if (modalMode === 'create') {
        const create = toCreatePayload(form);
        const files = (previewDraft ?? []).filter((entry): entry is File => entry instanceof File);
        const { inventoryItem } = await adminInventoryApi.create(create);
        createdOrUpdatedId = inventoryItem.id;
        if (files.length > 0) {
          await adminInventoryApi.uploadImages(inventoryItem.id, files);
        }
      } else if (selected) {
        const originalUrls = selected.previewImages ?? [];
        const draftEntries = previewDraft ?? originalUrls;
        const keptUrls = draftEntries.filter((entry): entry is string => typeof entry === 'string');
        const newFiles = draftEntries.filter((entry): entry is File => entry instanceof File);
        const existingChanged =
          keptUrls.length !== originalUrls.length ||
          keptUrls.some((url, index) => url !== originalUrls[index]);

        const update = toUpdatePayload(
          form,
          selected,
          existingChanged ? keptUrls : undefined,
        );
        await adminInventoryApi.update(selected.id, update);
        createdOrUpdatedId = selected.id;
        if (newFiles.length > 0) {
          await adminInventoryApi.uploadImages(selected.id, newFiles);
        }
      }

      catalogApi.clearCache();
      setModalMode(null);
      setPreviewDraft(null);
      reload();
    } catch (err) {
      if (createdOrUpdatedId && modalMode === 'create') {
        setModalError(
          `Đã tạo tài khoản (${formatShortId(createdOrUpdatedId)}) nhưng chưa tải được ảnh: ${getAdminErrorMessage(err, 'Lỗi tải ảnh')}`,
        );
        reload();
      } else {
        setModalError(getAdminErrorMessage(err, 'Không thể lưu tài khoản kho.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const productSelectOptions = [
    { label: 'Chọn Kho sản phẩm', value: '' },
    ...productOptions.map((product) => ({
      label: `${product.name}${product.status !== 'ACTIVE' ? ` (${product.status})` : ''}`,
      value: product.id,
    })),
    ...(form.productId && !productOptions.some((p) => p.id === form.productId)
      ? [{ label: `Kho hiện tại (${formatShortId(form.productId)})`, value: form.productId }]
      : []),
  ];

  const isLockedStatus =
    modalMode === 'edit' &&
    selected !== null &&
    selected.status !== 'AVAILABLE' &&
    selected.status !== 'VOID';

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Tài khoản TikTok trong kho</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Thêm tài khoản thủ công hoặc nhập hàng loạt (.txt / .xlsx), tải ảnh xem trước và cấu hình giá bán riêng cho từng tài khoản.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setBulkImportOpen(true)}>
            Nhập hàng loạt (.txt / .xlsx)
          </Button>
          <Button size="sm" onClick={openCreate}>
            Thêm tài khoản
          </Button>
        </div>
      </header>

      {importNotice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-200">
          <span>{importNotice}</span>
          <button
            type="button"
            onClick={() => setImportNotice(null)}
            className="cursor-pointer text-xs font-bold underline"
          >
            Đóng
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-3">
        <AdminSelectField
          label="Kho sản phẩm"
          value={productFilter}
          onChange={(e) => {
            beginRequest();
            setPage(1);
            setProductFilter(e.target.value);
          }}
          options={[
            { label: 'Tất cả Kho', value: '' },
            ...productOptions.map((p) => ({ label: p.name, value: p.id })),
          ]}
        />
        <AdminSelectField
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => {
            beginRequest();
            setPage(1);
            setStatusFilter(e.target.value as InventoryStatus | '');
          }}
          options={[
            { label: 'Tất cả trạng thái', value: '' },
            ...INVENTORY_STATUSES.map((status) => ({
              label: labelOf(INVENTORY_STATUS_LABELS, status),
              value: status,
            })),
          ]}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={reload} className="h-9 w-full">
            Làm mới
          </Button>
        </div>
      </section>

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : items.length === 0 ? (
        <AdminEmpty title="Chưa có tài khoản nào trong kho" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[960px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Kho</th>
                <th className="px-4 py-3 font-semibold">Ảnh xem trước</th>
                <th className="px-4 py-3 text-right font-semibold">Giá bán</th>
                <th className="px-4 py-3 text-right font-semibold">Giá vốn</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold">Ngày bán</th>
                <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {items.map((item) => {
                const imgCount = item.previewImages?.length ?? 0;
                const priceOk = Number(item.price) > 0;
                return (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                      <ShortId value={item.id} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#DCE4F8]">
                        {item.product?.name ?? <ShortId value={item.productId} />}
                      </div>
                      {item.publicMetadata?.niche && (
                        <div className="text-[11px] text-[#7F8BA5]">
                          {item.publicMetadata.niche} · {item.publicMetadata.followerCount ?? 0} flw
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {imgCount > 0 ? (
                        <div className="flex items-center gap-2">
                          <img
                            src={item.previewImages[0]}
                            alt=""
                            className="h-9 w-9 rounded-lg border border-white/10 object-cover"
                          />
                          <span className="text-xs font-semibold text-emerald-300">{imgCount} ảnh</span>
                        </div>
                      ) : (
                        <span className="inline-flex rounded-full border border-amber-400/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                          Chưa có ảnh
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[12px] font-bold text-sky-300">
                      {priceOk ? formatCurrency(item.price) : <span className="text-amber-300">0₫</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[12px] text-amber-300">
                      {item.costPrice ? formatCurrency(item.costPrice) : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={inventoryStatusTone(item.status)}
                        label={labelOf(INVENTORY_STATUS_LABELS, item.status)}
                      />
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">
                      {item.soldAt ? formatDateTime(item.soldAt) : '-'}
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(item.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => void openItem(item, 'detail')}
                          className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                        >
                          Xem
                        </button>
                        <button
                          type="button"
                          onClick={() => void openItem(item, 'edit')}
                          className="text-[12px] font-bold text-[#35FFB1] hover:underline cursor-pointer"
                        >
                          Sửa / Ảnh / Giá
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={changePage} />

      <AdminModal
        open={modalMode !== null}
        title={
          modalMode === 'create'
            ? 'Thêm tài khoản TikTok vào kho'
            : modalMode === 'edit'
              ? 'Cập nhật tài khoản kho'
              : 'Chi tiết tài khoản kho'
        }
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
          <div className="flex flex-col gap-4">
            {modalError && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
                {modalError}
              </div>
            )}
            <AdminDetailGrid
              items={[
                { label: 'ID', value: <ShortId value={selected.id} /> },
                { label: 'Kho', value: selected.product?.name ?? <ShortId value={selected.productId} /> },
                { label: 'Giá bán', value: formatCurrency(selected.price) },
                { label: 'Giá vốn', value: selected.costPrice ? formatCurrency(selected.costPrice) : null },
                { label: 'Trạng thái', value: labelOf(INVENTORY_STATUS_LABELS, selected.status) },
                { label: 'ID dòng đơn', value: <ShortId value={selected.orderItemId} /> },
                { label: 'Giữ chỗ đến', value: selected.reservedUntil ? formatDateTime(selected.reservedUntil) : null },
                { label: 'Ngày bán', value: selected.soldAt ? formatDateTime(selected.soldAt) : null },
                { label: 'Thông tin công khai', value: stringifyJson(selected.publicMetadata) },
                { label: 'Dữ liệu bổ sung', value: stringifyJson(selected.metadata) },
                { label: 'Cập nhật lúc', value: formatDateTime(selected.updatedAt) },
              ]}
            />
            {selected.previewImages?.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold uppercase text-[#94A3B8]">
                  Ảnh xem trước ({selected.previewImages.length})
                </span>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {selected.previewImages.map((url, idx) => (
                    <img
                      key={`${url}-${idx}`}
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="aspect-[4/3] w-full rounded-lg border border-white/10 object-cover"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {modalError && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200 md:col-span-2">
                {modalError}
              </div>
            )}

            <div className="rounded-xl border border-sky-400/25 bg-sky-500/10 px-3.5 py-2.5 text-xs text-sky-100 md:col-span-2">
              Tài khoản sẽ tự động hiển thị lên sàn cho khách khi: <strong>Trạng thái = Còn hàng</strong>,{' '}
              <strong>Giá bán &gt; 0</strong>, <strong>Kho đang bán (ACTIVE)</strong> và{' '}
              <strong>có ít nhất 1 ảnh xem trước</strong>.
            </div>

            {isLockedStatus && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 md:col-span-2">
                Tài khoản đang ở trạng thái <strong>{labelOf(INVENTORY_STATUS_LABELS, selected.status)}</strong>,
                hệ thống khóa chỉnh sửa Kho, Giá bán và Ảnh xem trước.
              </div>
            )}

            <AdminSelectField
              label="Kho sản phẩm"
              value={form.productId}
              disabled={saving || isLockedStatus}
              onChange={(e) => setForm((current) => ({ ...current, productId: e.target.value }))}
              options={productSelectOptions}
            />

            <AdminField
              label="Giá bán (VND)"
              placeholder="VD: 120000"
              inputMode="decimal"
              disabled={saving || isLockedStatus}
              value={form.price}
              onChange={(e) => setForm((current) => ({ ...current, price: e.target.value }))}
            />

            {modalMode === 'edit' && (
              <AdminSelectField
                label="Trạng thái"
                value={form.status}
                disabled={saving}
                onChange={(e) => setForm((current) => ({ ...current, status: e.target.value as InventoryStatus }))}
                options={INVENTORY_STATUSES.map((status) => ({
                  label: labelOf(INVENTORY_STATUS_LABELS, status),
                  value: status,
                }))}
              />
            )}

            <AdminField
              className={modalMode === 'edit' ? '' : 'md:col-span-2'}
              label="Giá vốn (VND, tùy chọn)"
              placeholder="VD: 50000"
              inputMode="decimal"
              disabled={saving}
              value={form.costPrice}
              onChange={(e) => setForm((current) => ({ ...current, costPrice: e.target.value }))}
            />

            <div className="flex flex-col gap-2 md:col-span-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                Ảnh thông tin tài khoản (Preview Images)
              </span>
              <ProductImages
                key={selected?.id ?? 'create'}
                original={modalMode === 'edit' ? (selected?.previewImages ?? []) : []}
                draft={previewDraft}
                onChange={setPreviewDraft}
                disabled={saving || isLockedStatus}
              />
            </div>

            <AdminField
              label="Số người theo dõi"
              type="number"
              min={0}
              disabled={saving}
              value={form.followerCount}
              onChange={(e) => setForm((current) => ({ ...current, followerCount: e.target.value }))}
            />
            <AdminField
              label="Số video"
              type="number"
              min={0}
              disabled={saving}
              value={form.videoCount}
              onChange={(e) => setForm((current) => ({ ...current, videoCount: e.target.value }))}
            />
            <AdminField
              className="md:col-span-2"
              label="Chủ đề kênh (niche)"
              maxLength={100}
              placeholder="VD: Du lịch, Ẩm thực, Gaming..."
              disabled={saving}
              value={form.niche}
              onChange={(e) => setForm((current) => ({ ...current, niche: e.target.value }))}
            />

            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#070B14] p-4 md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                    Thông tin đăng nhập bàn giao (Mã hóa AES-256)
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
                  label={
                    modalMode === 'create'
                      ? 'Payload tài khoản (JSON)'
                      : 'Payload tài khoản (JSON, để trống nếu không đổi)'
                  }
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
              label="Dữ liệu bổ sung nội bộ (JSON, không bắt buộc)"
              value={form.metadata}
              onChange={(e) => setForm((current) => ({ ...current, metadata: e.target.value }))}
            />
          </div>
        )}
      </AdminModal>

      <InventoryBulkImportModal
        open={bulkImportOpen}
        onClose={() => setBulkImportOpen(false)}
        products={productOptions}
        defaultProductId={productFilter || productOptions[0]?.id}
        onImported={(res) => {
          catalogApi.clearCache();
          setImportNotice(
            `Đã nhập thành công ${res.importedCount} tài khoản TikTok vào kho. Đừng quên tải ảnh xem trước (previewImages) cho từng tài khoản để hiển thị lên sàn.`,
          );
          reload();
        }}
      />
    </div>
  );
}
