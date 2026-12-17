import { useEffect, useState } from 'react';
import { adminCatalogApi, adminInventoryApi, adminPurchaseApi } from '../../common/apis/adminApi';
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
  CostTier,
  InventoryImportPreset,
  PurchaseBatch,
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
import { InventoryBulkImportModal } from '../../components/InventoryBulkImportModal/InventoryBulkImportModal';
import { ShortId } from '../../components/ShortId/ShortId';
import { StatusBadge } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

type PurchaseTab = 'import' | 'batches' | 'tiers';

export default function AdminPurchasePage() {
  const [tab, setTab] = useState<PurchaseTab>('import');
  const [batches, setBatches] = useState<PurchaseBatch[]>([]);
  const [tiers, setTiers] = useState<CostTier[]>([]);
  const [presets, setPresets] = useState<InventoryImportPreset[]>([]);
  const [products, setProducts] = useState<AdminProductDto[]>([]);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [importPresetId, setImportPresetId] = useState<string | undefined>(undefined);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [deletingPreset, setDeletingPreset] = useState<InventoryImportPreset | null>(null);

  const [filterProductId, setFilterProductId] = useState('');

  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  // Cost calculation widgets (API 51, 52)
  const [calcProductId, setCalcProductId] = useState('');
  const [calcQuantity, setCalcQuantity] = useState('10');
  const [calcResult, setCalcResult] = useState<string | null>(null);
  const [avgCostResult, setAvgCostResult] = useState<string | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);

  // Batch modal
  const [batchModal, setBatchModal] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<PurchaseBatch | null>(null);
  const [batchForm, setBatchForm] = useState({
    productId: '',
    batchNumber: '',
    quantity: '10',
    costPerUnit: '',
    purchaseDate: '',
    supplier: '',
    notes: '',
  });
  const [deletingBatch, setDeletingBatch] = useState<PurchaseBatch | null>(null);

  // Tier modal
  const [tierModal, setTierModal] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [selectedTier, setSelectedTier] = useState<CostTier | null>(null);
  const [tierForm, setTierForm] = useState({
    productId: '',
    quantityFrom: '1',
    quantityTo: '',
    costPerUnit: '',
    isActive: true,
  });
  const [deletingTier, setDeletingTier] = useState<CostTier | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminCatalogApi
      .products({ page: 1, pageSize: 100 })
      .catch(() => ({ items: [] as AdminProductDto[] }))
      .then((prodRes) => {
        if (cancelled) return;
        const filtered = prodRes.items.filter((p) => !p.slug.startsWith('buff-'));
        setProducts(filtered);
        if (filtered[0]) {
          setCalcProductId((cur) => cur || filtered[0].id);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (tab === 'import') {
      adminInventoryApi
        .importPresets({ page: 1, pageSize: 50 })
        .then((res) => {
          if (cancelled) return;
          setPresets(res.items);
          setError(null);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(getAdminErrorMessage(err, 'Không thể tải danh sách Preset nguồn hàng.'));
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    const req =
      tab === 'batches'
        ? adminPurchaseApi.batches({
            productId: filterProductId || undefined,
          })
        : adminPurchaseApi.costTiers({ productId: filterProductId || undefined });

    req
      .then((res) => {
        if (cancelled) return;
        if (tab === 'batches') setBatches(Array.isArray(res) ? (res as PurchaseBatch[]) : []);
        else setTiers(Array.isArray(res) ? (res as CostTier[]) : []);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải dữ liệu nhập hàng / giá vốn.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tab, filterProductId, reloadKey, setError, setLoading]);

  const productName = (id: string) => products.find((p) => p.id === id)?.name;

  const runCostTools = async () => {
    const qty = Number(calcQuantity);
    if (!calcProductId || !Number.isInteger(qty) || qty < 1) return;
    setCalculating(true);
    setCalcError(null);
    try {
      const [calc, avg] = await Promise.all([
        adminPurchaseApi.calculateCost({ productId: calcProductId, quantity: qty }),
        adminPurchaseApi.averageCost(calcProductId),
      ]);
      setCalcResult(calc.cost);
      setAvgCostResult(avg.averageCost);
    } catch (err) {
      setCalcError(getAdminErrorMessage(err, 'Không thể tính giá vốn.'));
    } finally {
      setCalculating(false);
    }
  };

  const openBatch = async (batch: PurchaseBatch | null, mode: 'create' | 'edit' | 'detail') => {
    setFormError(null);
    setSelectedBatch(batch);
    if (mode === 'create' || !batch) {
      setBatchForm({
        productId: products[0]?.id ?? '',
        batchNumber: '',
        quantity: '10',
        costPerUnit: '',
        purchaseDate: toDateTimeLocal(new Date().toISOString()),
        supplier: '',
        notes: '',
      });
    } else {
      setBatchForm({
        productId: batch.productId,
        batchNumber: batch.batchNumber,
        quantity: String(batch.quantity),
        costPerUnit: String(batch.costPerUnit),
        purchaseDate: toDateTimeLocal(batch.purchaseDate),
        supplier: batch.supplier || '',
        notes: batch.notes || '',
      });
    }
    setBatchModal(mode);
    if (batch && mode !== 'create') {
      try {
        const fresh = await adminPurchaseApi.batch(batch.id);
        setSelectedBatch(fresh);
      } catch {
        // Giữ dữ liệu hiện có nếu detail lỗi.
      }
    }
  };

  const saveBatch = async () => {
    setFormError(null);
    const qty = Number(batchForm.quantity);
    if (!batchForm.batchNumber.trim() || !Number.isInteger(qty) || qty < 1 || !(Number(batchForm.costPerUnit) > 0)) {
      setFormError('Vui lòng nhập mã lô, số lượng (>= 1) và giá vốn / đơn vị hợp lệ.');
      return;
    }
    setSaving(true);
    try {
      if (batchModal === 'create') {
        await adminPurchaseApi.createBatch({
          productId: batchForm.productId,
          batchNumber: batchForm.batchNumber.trim(),
          quantity: qty,
          costPerUnit: batchForm.costPerUnit.trim(),
          purchaseDate: fromDateTimeLocal(batchForm.purchaseDate) || new Date().toISOString(),
          supplier: optionalString(batchForm.supplier),
          notes: optionalString(batchForm.notes),
        });
      } else if (batchModal === 'edit' && selectedBatch) {
        await adminPurchaseApi.updateBatch(selectedBatch.id, {
          batchNumber: batchForm.batchNumber.trim(),
          quantity: qty,
          costPerUnit: batchForm.costPerUnit.trim(),
          purchaseDate: fromDateTimeLocal(batchForm.purchaseDate),
          supplier: optionalString(batchForm.supplier),
          notes: optionalString(batchForm.notes),
        });
      }
      setBatchModal(null);
      reload();
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể lưu lô nhập hàng.'));
    } finally {
      setSaving(false);
    }
  };

  const openTier = async (tier: CostTier | null, mode: 'create' | 'edit' | 'detail') => {
    setFormError(null);
    setSelectedTier(tier);
    if (mode === 'create' || !tier) {
      setTierForm({
        productId: products[0]?.id ?? '',
        quantityFrom: '1',
        quantityTo: '',
        costPerUnit: '',
        isActive: true,
      });
    } else {
      setTierForm({
        productId: tier.productId,
        quantityFrom: String(tier.quantityFrom),
        quantityTo: tier.quantityTo !== null ? String(tier.quantityTo) : '',
        costPerUnit: String(tier.costPerUnit),
        isActive: tier.isActive,
      });
    }
    setTierModal(mode);
    if (tier && mode !== 'create') {
      try {
        const fresh = await adminPurchaseApi.costTier(tier.id);
        setSelectedTier(fresh);
      } catch {
        // Bỏ qua
      }
    }
  };

  const saveTier = async () => {
    setFormError(null);
    const qFrom = Number(tierForm.quantityFrom);
    if (!Number.isInteger(qFrom) || qFrom < 1 || !(Number(tierForm.costPerUnit) > 0)) {
      setFormError('Số lượng bắt đầu (>= 1) và giá vốn hợp lệ là bắt buộc.');
      return;
    }
    const qTo = tierForm.quantityTo.trim() !== '' ? Number(tierForm.quantityTo.trim()) : undefined;
    setSaving(true);
    try {
      if (tierModal === 'create') {
        await adminPurchaseApi.createCostTier({
          productId: tierForm.productId,
          quantityFrom: qFrom,
          quantityTo: qTo,
          costPerUnit: tierForm.costPerUnit.trim(),
        });
      } else if (tierModal === 'edit' && selectedTier) {
        await adminPurchaseApi.updateCostTier(selectedTier.id, {
          quantityFrom: qFrom,
          quantityTo: qTo,
          costPerUnit: tierForm.costPerUnit.trim(),
          isActive: tierForm.isActive,
        });
      }
      setTierModal(null);
      reload();
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể lưu bậc giá vốn.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleteLoading(true);
    try {
      if (deletingPreset) {
        await adminInventoryApi.deleteImportPreset(deletingPreset.id);
        setDeletingPreset(null);
      } else if (deletingBatch) {
        await adminPurchaseApi.removeBatch(deletingBatch.id);
        setDeletingBatch(null);
      } else if (deletingTier) {
        await adminPurchaseApi.removeCostTier(deletingTier.id);
        setDeletingTier(null);
      }
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa bản ghi.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Nhập hàng TikTok &amp; Giá vốn</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Import tài khoản TikTok từ tệp .txt / .xlsx, quản lý Preset nguồn hàng, lô nhập và bậc giá vốn.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              if (tab === 'import') {
                setImportPresetId(undefined);
                setBulkImportOpen(true);
              } else if (tab === 'batches') {
                void openBatch(null, 'create');
              } else {
                void openTier(null, 'create');
              }
            }}
          >
            {tab === 'import'
              ? 'Import tài khoản TikTok (.txt / .xlsx)'
              : tab === 'batches'
                ? 'Tạo lô nhập'
                : 'Thêm bậc giá vốn'}
          </Button>
          <div className="flex gap-1 rounded-[10px] border border-white/10 bg-[#0B1020] p-1">
            <button
              type="button"
              onClick={() => {
                beginRequest();
                setTab('import');
              }}
              className={
                tab === 'import'
                  ? 'rounded-[8px] bg-[#162033CC] px-3 py-1.5 text-[12px] font-bold text-white'
                  : 'rounded-[8px] px-3 py-1.5 text-[12px] font-medium text-[#94A3B8]'
              }
            >
              Import TikTok &amp; Preset
            </button>
            <button
              type="button"
              onClick={() => {
                beginRequest();
                setTab('batches');
              }}
              className={
                tab === 'batches'
                  ? 'rounded-[8px] bg-[#162033CC] px-3 py-1.5 text-[12px] font-bold text-white'
                  : 'rounded-[8px] px-3 py-1.5 text-[12px] font-medium text-[#94A3B8]'
              }
            >
              Lô nhập hàng
            </button>
            <button
              type="button"
              onClick={() => {
                beginRequest();
                setTab('tiers');
              }}
              className={
                tab === 'tiers'
                  ? 'rounded-[8px] bg-[#162033CC] px-3 py-1.5 text-[12px] font-bold text-white'
                  : 'rounded-[8px] px-3 py-1.5 text-[12px] font-medium text-[#94A3B8]'
              }
            >
              Bậc giá vốn
            </button>
          </div>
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

      {tab !== 'import' && (
        <>
          {/* Công cụ tính giá vốn */}
          <section className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4">
            <AdminSelectField
              label="Sản phẩm TikTok tính giá vốn"
              value={calcProductId}
              onChange={(e) => setCalcProductId(e.target.value)}
              options={
                products.length
                  ? products.map((p) => ({ label: p.name, value: p.id }))
                  : [{ label: 'Chưa có sản phẩm TikTok', value: '' }]
              }
              className="min-w-56 flex-1"
            />
            <AdminField
              label="Số lượng"
              type="number"
              min={1}
              value={calcQuantity}
              onChange={(e) => setCalcQuantity(e.target.value)}
              className="w-32"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={calculating || !calcProductId}
              onClick={() => void runCostTools()}
              className="h-9"
            >
              {calculating ? 'Đang tính...' : 'Tính giá vốn & TB'}
            </Button>
            {(calcResult !== null || avgCostResult !== null) && (
              <div className="flex flex-wrap gap-4 rounded-xl border border-sky-400/25 bg-[#07080D] px-3.5 py-2 text-xs">
                <span>
                  Giá vốn/đơn vị theo SL:{' '}
                  <strong className="font-mono text-sky-300">{formatCurrency(calcResult ?? 0)}</strong>
                </span>
                <span>
                  Giá vốn TB:{' '}
                  <strong className="font-mono text-emerald-300">
                    {formatCurrency(avgCostResult ?? 0)}
                  </strong>
                </span>
              </div>
            )}
            {calcError && (
              <p role="alert" className="w-full text-xs font-semibold text-[#FF5C5C]">
                {calcError}
              </p>
            )}
          </section>

          {/* Bộ lọc danh sách */}
          <section className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4">
            <AdminSelectField
              label="Lọc theo sản phẩm TikTok"
              value={filterProductId}
              onChange={(e) => {
                beginRequest();
                setFilterProductId(e.target.value);
              }}
              options={[
                { label: 'Tất cả sản phẩm TikTok', value: '' },
                ...products.map((p) => ({ label: p.name, value: p.id })),
              ]}
              className="min-w-56"
            />
          </section>
        </>
      )}

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : tab === 'import' ? (
        presets.length === 0 ? (
          <AdminEmpty
            title="Chưa có Preset nguồn hàng nào"
            description="Bấm Import tài khoản TikTok (.txt / .xlsx) để tải tệp, map cột và lưu Preset tái sử dụng."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[880px] text-left text-[13px]">
              <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                <tr>
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Tên Preset</th>
                  <th className="px-4 py-3 font-semibold">Nguồn hàng</th>
                  <th className="px-4 py-3 font-semibold">Định dạng</th>
                  <th className="px-4 py-3 font-semibold">Số cột map</th>
                  <th className="px-4 py-3 text-right font-semibold">Giá vốn mặc định</th>
                  <th className="px-4 py-3 font-semibold">Cập nhật lúc</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {presets.map((preset) => (
                  <tr key={preset.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                      <ShortId value={preset.id} />
                    </td>
                    <td className="px-4 py-3 font-bold text-[#DCE4F8]">{preset.name}</td>
                    <td className="px-4 py-3 text-[#94A3B8]">{preset.sourceName || '-'}</td>
                    <td className="px-4 py-3 font-mono text-xs text-sky-300">
                      {preset.fileType}
                      {preset.fileType === 'TXT' && preset.config.delimiter
                        ? ` (${preset.config.delimiter === '\t' ? 'Tab' : preset.config.delimiter})`
                        : ''}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#DCE4F8]">
                      {preset.config.columnMappings.length}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-amber-300">
                      {preset.config.defaultCostPrice
                        ? formatCurrency(preset.config.defaultCostPrice)
                        : '-'}
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">
                      {formatDateTime(preset.updatedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setImportPresetId(preset.id);
                            setBulkImportOpen(true);
                          }}
                          className="cursor-pointer text-[12px] font-bold text-[#0EA5FF] hover:underline"
                        >
                          Dùng để Import
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPreset(preset)}
                          className="cursor-pointer text-[12px] font-bold text-[#FF5C5C] hover:underline"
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
        )
      ) : tab === 'batches' ? (
        batches.length === 0 ? (
          <AdminEmpty title="Chưa có lô nhập hàng" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[920px] text-left text-[13px]">
              <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                <tr>
                  <th className="px-4 py-3 font-semibold">ID</th>
                  <th className="px-4 py-3 font-semibold">Mã lô</th>
                  <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                  <th className="px-4 py-3 text-right font-semibold">SL</th>
                  <th className="px-4 py-3 text-right font-semibold">Giá vốn/SP</th>
                  <th className="px-4 py-3 text-right font-semibold">Tổng vốn</th>
                  <th className="px-4 py-3 font-semibold">Ngày nhập</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {batches.map((b) => {
                  const name = productName(b.productId);
                  return (
                    <tr key={b.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                        <ShortId value={b.id} />
                      </td>
                      <td className="px-4 py-3 font-mono text-[#DCE4F8]">{b.batchNumber}</td>
                      <td className="px-4 py-3 text-[#DCE4F8]">
                        {name ?? <ShortId value={b.productId} />}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">{b.quantity}</td>
                      <td className="px-4 py-3 text-right font-mono text-[#94A3B8]">
                        {formatCurrency(b.costPerUnit)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sky-300">
                        {formatCurrency(b.totalCost)}
                      </td>
                      <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(b.purchaseDate)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-2.5">
                          <button
                            type="button"
                            onClick={() => void openBatch(b, 'detail')}
                            className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                          >
                            Xem
                          </button>
                          <button
                            type="button"
                            onClick={() => void openBatch(b, 'edit')}
                            className="text-[12px] font-bold text-[#35FFB1] hover:underline cursor-pointer"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingBatch(b)}
                            className="text-[12px] font-bold text-[#FF5C5C] hover:underline cursor-pointer"
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : tiers.length === 0 ? (
        <AdminEmpty title="Chưa có bậc giá vốn" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                <th className="px-4 py-3 text-right font-semibold">Từ SL</th>
                <th className="px-4 py-3 text-right font-semibold">Đến SL</th>
                <th className="px-4 py-3 text-right font-semibold">Giá vốn / SP</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tiers.map((t) => {
                const name = productName(t.productId);
                return (
                  <tr key={t.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                      <ShortId value={t.id} />
                    </td>
                    <td className="px-4 py-3 text-[#DCE4F8]">
                      {name ?? <ShortId value={t.productId} />}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">{t.quantityFrom}</td>
                    <td className="px-4 py-3 text-right font-mono text-[#94A3B8]">
                      {t.quantityTo ?? '∞'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-sky-300">
                      {formatCurrency(t.costPerUnit)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={booleanTone(t.isActive)}
                        label={t.isActive ? 'Đang bật' : 'Đang tắt'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-2.5">
                        <button
                          type="button"
                          onClick={() => void openTier(t, 'detail')}
                          className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                        >
                          Xem
                        </button>
                        <button
                          type="button"
                          onClick={() => void openTier(t, 'edit')}
                          className="text-[12px] font-bold text-[#35FFB1] hover:underline cursor-pointer"
                        >
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTier(t)}
                          className="text-[12px] font-bold text-[#FF5C5C] hover:underline cursor-pointer"
                        >
                          Xóa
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

      {/* Batch Modal */}
      <AdminModal
        open={batchModal !== null}
        title={
          batchModal === 'create'
            ? 'Tạo lô nhập hàng'
            : batchModal === 'edit'
              ? `Sửa lô: ${selectedBatch?.batchNumber}`
              : `Chi tiết lô: ${selectedBatch?.batchNumber}`
        }
        onClose={() => {
          if (!saving) setBatchModal(null);
        }}
        footer={
          batchModal === 'detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setBatchModal(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveBatch()} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {formError && <p className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">{formError}</p>}
        {batchModal === 'detail' && selectedBatch ? (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: <ShortId value={selectedBatch.id} /> },
              { label: 'Mã lô', value: selectedBatch.batchNumber },
              {
                label: 'Sản phẩm',
                value: productName(selectedBatch.productId) ?? <ShortId value={selectedBatch.productId} />,
              },
              { label: 'Số lượng', value: selectedBatch.quantity },
              { label: 'Giá vốn / SP', value: formatCurrency(selectedBatch.costPerUnit) },
              { label: 'Tổng vốn', value: formatCurrency(selectedBatch.totalCost) },
              { label: 'Nhà cung cấp', value: selectedBatch.supplier },
              { label: 'Ngày nhập', value: formatDateTime(selectedBatch.purchaseDate) },
              { label: 'Ghi chú', value: selectedBatch.notes },
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {batchModal === 'create' && (
              <AdminSelectField
                className="md:col-span-2"
                label="Sản phẩm"
                value={batchForm.productId}
                disabled={saving}
                onChange={(e) => setBatchForm((f) => ({ ...f, productId: e.target.value }))}
                options={products.map((p) => ({ label: p.name, value: p.id }))}
              />
            )}
            <AdminField
              label="Mã lô"
              value={batchForm.batchNumber}
              disabled={saving}
              onChange={(e) => setBatchForm((f) => ({ ...f, batchNumber: e.target.value }))}
            />
            <AdminField
              label="Số lượng (>= 1)"
              type="number"
              min={1}
              value={batchForm.quantity}
              disabled={saving}
              onChange={(e) => setBatchForm((f) => ({ ...f, quantity: e.target.value }))}
            />
            <AdminField
              label="Giá vốn mỗi SP (chuỗi VND)"
              value={batchForm.costPerUnit}
              disabled={saving}
              onChange={(e) => setBatchForm((f) => ({ ...f, costPerUnit: e.target.value }))}
            />
            <AdminField
              label="Ngày nhập"
              type="datetime-local"
              value={batchForm.purchaseDate}
              disabled={saving}
              onChange={(e) => setBatchForm((f) => ({ ...f, purchaseDate: e.target.value }))}
            />
            <AdminField
              className="md:col-span-2"
              label="Nhà cung cấp (tùy chọn)"
              value={batchForm.supplier}
              disabled={saving}
              onChange={(e) => setBatchForm((f) => ({ ...f, supplier: e.target.value }))}
            />
            <AdminTextAreaField
              className="md:col-span-2"
              label="Ghi chú (tùy chọn)"
              value={batchForm.notes}
              disabled={saving}
              onChange={(e) => setBatchForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>
        )}
      </AdminModal>

      {/* Cost Tier Modal */}
      <AdminModal
        open={tierModal !== null}
        title={
          tierModal === 'create'
            ? 'Thêm bậc giá vốn'
            : tierModal === 'edit'
              ? 'Sửa bậc giá vốn'
              : 'Chi tiết bậc giá vốn'
        }
        onClose={() => {
          if (!saving) setTierModal(null);
        }}
        footer={
          tierModal === 'detail' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setTierModal(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveTier()} disabled={saving}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {formError && <p className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">{formError}</p>}
        {tierModal === 'detail' && selectedTier ? (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: <ShortId value={selectedTier.id} /> },
              {
                label: 'Sản phẩm',
                value: productName(selectedTier.productId) ?? <ShortId value={selectedTier.productId} />,
              },
              { label: 'Từ số lượng', value: selectedTier.quantityFrom },
              { label: 'Đến số lượng', value: selectedTier.quantityTo ?? 'Không giới hạn' },
              { label: 'Giá vốn / SP', value: formatCurrency(selectedTier.costPerUnit) },
              { label: 'Đang bật', value: selectedTier.isActive ? 'Có' : 'Không' },
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {tierModal === 'create' && (
              <AdminSelectField
                className="md:col-span-2"
                label="Sản phẩm"
                value={tierForm.productId}
                disabled={saving}
                onChange={(e) => setTierForm((f) => ({ ...f, productId: e.target.value }))}
                options={products.map((p) => ({ label: p.name, value: p.id }))}
              />
            )}
            <AdminField
              label="Từ số lượng (>= 1)"
              type="number"
              min={1}
              value={tierForm.quantityFrom}
              disabled={saving}
              onChange={(e) => setTierForm((f) => ({ ...f, quantityFrom: e.target.value }))}
            />
            <AdminField
              label="Đến số lượng (để trống nếu vô hạn)"
              type="number"
              min={1}
              value={tierForm.quantityTo}
              disabled={saving}
              onChange={(e) => setTierForm((f) => ({ ...f, quantityTo: e.target.value }))}
            />
            <AdminField
              label="Giá vốn / SP (chuỗi VND)"
              value={tierForm.costPerUnit}
              disabled={saving}
              onChange={(e) => setTierForm((f) => ({ ...f, costPerUnit: e.target.value }))}
            />
            {tierModal === 'edit' && (
              <label className="flex items-center gap-2 pt-6 text-[13px] text-[#DCE4F8]">
                <input
                  type="checkbox"
                  checked={tierForm.isActive}
                  disabled={saving}
                  onChange={(e) => setTierForm((f) => ({ ...f, isActive: e.target.checked }))}
                />
                Đang bật
              </label>
            )}
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={deletingBatch !== null || deletingTier !== null || deletingPreset !== null}
        title={
          deletingPreset
            ? 'Xóa Preset nguồn hàng'
            : deletingBatch
              ? 'Xóa lô nhập hàng'
              : 'Xóa bậc giá vốn'
        }
        description={
          deletingPreset
            ? `Xác nhận xóa preset "${deletingPreset.name}"?`
            : deletingBatch
              ? `Xác nhận xóa lô ${deletingBatch.batchNumber}?`
              : `Xác nhận xóa bậc giá vốn này?`
        }
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          setDeletingPreset(null);
          setDeletingBatch(null);
          setDeletingTier(null);
        }}
      />

      <InventoryBulkImportModal
        open={bulkImportOpen}
        onClose={() => {
          setBulkImportOpen(false);
          setImportPresetId(undefined);
        }}
        products={products}
        defaultProductId={filterProductId || products[0]?.id}
        defaultPresetId={importPresetId}
        onImported={(res) => {
          setImportNotice(`Đã nhập thành công ${res.importedCount} tài khoản TikTok vào kho.`);
          reload();
        }}
      />
    </div>
  );
}
