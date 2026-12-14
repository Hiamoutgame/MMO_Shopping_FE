import { useEffect, useState } from 'react';
import {
  adminAnalyticsApi,
  adminCatalogApi,
  adminSeasonApi,
} from '../../common/apis/adminApi';
import {
  fromDateTimeLocal,
  getAdminErrorMessage,
  optionalString,
} from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import type {
  AdminProductDto,
  ProfitRecord,
  ProfitSummaryDto,
  Season,
} from '../../common/models/admin';
import { AdminField, AdminSelectField } from '../../components/AdminForm/AdminForm';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

export default function AdminProfitPage() {
  const [records, setRecords] = useState<ProfitRecord[]>([]);
  const [summary, setSummary] = useState<ProfitSummaryDto | null>(null);
  const [products, setProducts] = useState<AdminProductDto[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);

  const [filterProductId, setFilterProductId] = useState('');
  const [filterSeasonId, setFilterSeasonId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [appliedDates, setAppliedDates] = useState<{ startDate?: string; endDate?: string }>({});

  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    orderId: '',
    productId: '',
    seasonId: '',
    quantity: '1',
    revenue: '',
    cost: '',
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminCatalogApi.products({ page: 1, pageSize: 100 }).catch(() => ({ items: [] as AdminProductDto[] })),
      adminSeasonApi.list().catch(() => [] as Season[]),
    ]).then(([prodRes, seasonRes]) => {
      if (cancelled) return;
      setProducts(prodRes.items);
      setSeasons(Array.isArray(seasonRes) ? seasonRes : []);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      adminAnalyticsApi.profitRecords({
        productId: filterProductId || undefined,
        seasonId: filterSeasonId || undefined,
      }),
      adminAnalyticsApi.profitSummary(appliedDates),
    ])
      .then(([recordsRes, summaryRes]) => {
        if (cancelled) return;
        setRecords(Array.isArray(recordsRes) ? recordsRes : []);
        setSummary(summaryRes ?? null);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải dữ liệu lợi nhuận.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filterProductId, filterSeasonId, appliedDates, reloadKey, setError, setLoading]);

  const applySummaryDates = () => {
    beginRequest();
    setAppliedDates({
      startDate: fromDateTimeLocal(startDate),
      endDate: fromDateTimeLocal(endDate),
    });
    reload();
  };

  const openCreate = () => {
    setForm({
      orderId: '',
      productId: products[0]?.id ?? '',
      seasonId: '',
      quantity: '1',
      revenue: '',
      cost: '',
    });
    setFormError(null);
    setCreateOpen(true);
  };

  const submitCreate = async () => {
    setFormError(null);
    const qty = Number(form.quantity);
    if (!form.orderId.trim() || !form.productId || !Number.isInteger(qty) || qty < 1) {
      setFormError('Vui lòng nhập ID đơn hàng, sản phẩm và số lượng >= 1.');
      return;
    }
    if (!form.revenue.trim() || !form.cost.trim()) {
      setFormError('Vui lòng nhập doanh thu và giá vốn (chuỗi VND).');
      return;
    }

    setSaving(true);
    try {
      await adminAnalyticsApi.createProfitRecord({
        orderId: form.orderId.trim(),
        productId: form.productId,
        quantity: qty,
        revenue: form.revenue.trim(),
        cost: form.cost.trim(),
        seasonId: optionalString(form.seasonId),
      });
      setCreateOpen(false);
      reload();
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể tạo bản ghi lợi nhuận.'));
    } finally {
      setSaving(false);
    }
  };

  const productName = (id: string) => products.find((p) => p.id === id)?.name || id;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Báo cáo Lợi nhuận</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Tổng hợp doanh thu, giá vốn và lợi nhuận.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Ghi nhận lợi nhuận
        </Button>
      </header>

      {summary && (
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
            <div className="text-[11px] uppercase text-[#566079]">Tổng doanh thu</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-white">
              {formatCurrency(summary.totalRevenue)}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
            <div className="text-[11px] uppercase text-[#566079]">Tổng giá vốn</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-amber-300">
              {formatCurrency(summary.totalCost)}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
            <div className="text-[11px] uppercase text-[#566079]">Tổng lợi nhuận</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-emerald-300">
              {formatCurrency(summary.totalProfit)}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
            <div className="text-[11px] uppercase text-[#566079]">Biên lợi nhuận TB</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-sky-300">
              {summary.averageMargin}%
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
            <div className="text-[11px] uppercase text-[#566079]">Số bản ghi</div>
            <div className="mt-1 font-mono text-lg font-extrabold text-white">
              {summary.recordCount}
            </div>
          </div>
        </section>
      )}

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-5">
        <AdminSelectField
          label="Sản phẩm"
          value={filterProductId}
          onChange={(e) => {
            beginRequest();
            setFilterProductId(e.target.value);
          }}
          options={[
            { label: 'Tất cả sản phẩm', value: '' },
            ...products.map((p) => ({ label: p.name, value: p.id })),
          ]}
        />
        <AdminSelectField
          label="Mùa / Sự kiện"
          value={filterSeasonId}
          onChange={(e) => {
            beginRequest();
            setFilterSeasonId(e.target.value);
          }}
          options={[
            { label: 'Tất cả mùa', value: '' },
            ...seasons.map((s) => ({ label: s.name, value: s.id })),
          ]}
        />
        <AdminField
          label="Từ ngày (Tổng hợp)"
          type="datetime-local"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
        <AdminField
          label="Đến ngày (Tổng hợp)"
          type="datetime-local"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={applySummaryDates} className="h-9 w-full">
            Áp dụng ngày
          </Button>
        </div>
      </section>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : records.length === 0 ? (
        <AdminEmpty title="Chưa có bản ghi lợi nhuận nào" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[920px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Thời gian</th>
                <th className="px-4 py-3 font-semibold">ID đơn hàng</th>
                <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                <th className="px-4 py-3 text-right font-semibold">SL</th>
                <th className="px-4 py-3 text-right font-semibold">Doanh thu</th>
                <th className="px-4 py-3 text-right font-semibold">Giá vốn</th>
                <th className="px-4 py-3 text-right font-semibold">Lợi nhuận</th>
                <th className="px-4 py-3 text-right font-semibold">Biên (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {records.map((rec) => (
                <tr key={rec.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(rec.recordedAt)}</td>
                  <td className="px-4 py-3 font-mono text-[12px] text-sky-300">{rec.orderId}</td>
                  <td className="px-4 py-3 text-[#DCE4F8]">{productName(rec.productId)}</td>
                  <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">{rec.quantity}</td>
                  <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">
                    {formatCurrency(rec.revenue)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-amber-300">
                    {formatCurrency(rec.cost)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-emerald-300">
                    {formatCurrency(rec.profit)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#94A3B8]">
                    {rec.profitMargin}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <AdminModal
        open={createOpen}
        title="Ghi nhận bản ghi lợi nhuận"
        description="Lợi nhuận và biên lợi nhuận sẽ được tính tự động từ doanh thu và giá vốn."
        onClose={() => {
          if (!saving) setCreateOpen(false);
        }}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)} disabled={saving}>
              Hủy
            </Button>
            <Button size="sm" onClick={() => void submitCreate()} disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </Button>
          </>
        }
      >
        {formError && <p className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">{formError}</p>}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <AdminField
            label="ID đơn hàng"
            value={form.orderId}
            disabled={saving}
            onChange={(e) => setForm((f) => ({ ...f, orderId: e.target.value }))}
          />
          <AdminSelectField
            label="Sản phẩm"
            value={form.productId}
            disabled={saving}
            onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}
            options={products.map((p) => ({ label: p.name, value: p.id }))}
          />
          <AdminSelectField
            label="Mùa (tùy chọn)"
            value={form.seasonId}
            disabled={saving}
            onChange={(e) => setForm((f) => ({ ...f, seasonId: e.target.value }))}
            options={[
              { label: 'Không gắn mùa', value: '' },
              ...seasons.map((s) => ({ label: s.name, value: s.id })),
            ]}
          />
          <AdminField
            label="Số lượng (>= 1)"
            type="number"
            min={1}
            value={form.quantity}
            disabled={saving}
            onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
          />
          <AdminField
            label="Doanh thu (chuỗi VND)"
            value={form.revenue}
            disabled={saving}
            onChange={(e) => setForm((f) => ({ ...f, revenue: e.target.value }))}
          />
          <AdminField
            label="Giá vốn (chuỗi VND)"
            value={form.cost}
            disabled={saving}
            onChange={(e) => setForm((f) => ({ ...f, cost: e.target.value }))}
          />
        </div>
      </AdminModal>
    </div>
  );
}
