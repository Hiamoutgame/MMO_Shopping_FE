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
  toDateTimeLocal,
} from '../../common/libs/adminForm';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import { labelOf, TEST_CAMPAIGN_STATUS_LABELS } from '../../common/libs/labels';
import type {
  AdminProductDto,
  Season,
  TestCampaign,
  TestCampaignEvaluationDto,
  TestCampaignStatus,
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
import { StatusBadge, type StatusTone } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const TEST_STATUSES: TestCampaignStatus[] = [
  'TESTING',
  'SUCCESS',
  'FAILED',
  'CONTINUE',
  'SCALE',
];

function testTone(status: TestCampaignStatus): StatusTone {
  switch (status) {
    case 'SUCCESS':
    case 'SCALE':
      return 'green';
    case 'TESTING':
      return 'amber';
    case 'CONTINUE':
      return 'blue';
    case 'FAILED':
      return 'red';
    default:
      return 'gray';
  }
}

export default function AdminTestCampaignsPage() {
  const [tests, setTests] = useState<TestCampaign[]>([]);
  const [products, setProducts] = useState<AdminProductDto[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [filterProductId, setFilterProductId] = useState('');

  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<TestCampaign | null>(null);
  const [modalMode, setModalMode] = useState<
    'create' | 'edit' | 'detail' | 'sale' | 'evaluate' | 'mark' | null
  >(null);
  const [form, setForm] = useState({
    productId: '',
    seasonId: '',
    name: '',
    testBudget: '',
    testQuantity: '10',
    costPerUnit: '',
    soldQuantity: '0',
    revenue: '',
    profit: '',
    status: 'TESTING' as TestCampaignStatus,
    startDate: '',
    endDate: '',
    conclusions: '',
  });
  const [saleForm, setSaleForm] = useState({ quantity: '1', salePrice: '' });
  const [markTarget, setMarkTarget] = useState<'success' | 'failed' | 'scale'>('success');
  const [markConclusions, setMarkConclusions] = useState('');
  const [evaluation, setEvaluation] = useState<TestCampaignEvaluationDto | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<TestCampaign | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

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
    adminAnalyticsApi
      .tests({ productId: filterProductId || undefined })
      .then((res) => {
        if (cancelled) return;
        setTests(Array.isArray(res) ? res : []);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải danh sách chiến dịch bán thử.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filterProductId, reloadKey, setError, setLoading]);

  const productName = (id: string) => products.find((p) => p.id === id)?.name || id;

  const openCreate = () => {
    setSelected(null);
    setForm({
      productId: products[0]?.id ?? '',
      seasonId: '',
      name: '',
      testBudget: '',
      testQuantity: '10',
      costPerUnit: '',
      soldQuantity: '0',
      revenue: '',
      profit: '',
      status: 'TESTING',
      startDate: toDateTimeLocal(new Date().toISOString()),
      endDate: '',
      conclusions: '',
    });
    setFormError(null);
    setModalMode('create');
  };

  const openTest = async (
    t: TestCampaign,
    mode: 'detail' | 'edit' | 'sale' | 'evaluate' | 'mark',
    targetMark?: 'success' | 'failed' | 'scale',
  ) => {
    setSelected(t);
    setFormError(null);
    setEvaluation(null);
    if (mode === 'mark' && targetMark) {
      setMarkTarget(targetMark);
      setMarkConclusions(t.conclusions || '');
    }
    if (mode === 'sale') {
      setSaleForm({ quantity: '1', salePrice: '' });
    }
    setForm({
      productId: t.productId,
      seasonId: t.seasonId || '',
      name: t.name,
      testBudget: String(t.testBudget),
      testQuantity: String(t.testQuantity),
      costPerUnit: String(t.costPerUnit),
      soldQuantity: String(t.soldQuantity),
      revenue: String(t.revenue),
      profit: String(t.profit),
      status: t.status,
      startDate: toDateTimeLocal(t.startDate),
      endDate: t.endDate ? toDateTimeLocal(t.endDate) : '',
      conclusions: t.conclusions || '',
    });
    setModalMode(mode);

    try {
      if (mode === 'evaluate') {
        const evalRes = await adminAnalyticsApi.evaluateTest(t.id);
        setEvaluation(evalRes);
        setSelected(evalRes.campaign);
      } else if (mode === 'detail' || mode === 'edit') {
        const fresh = await adminAnalyticsApi.test(t.id);
        setSelected(fresh);
      }
    } catch (err) {
      setFormError(getAdminErrorMessage(err, 'Không thể tải dữ liệu chiến dịch thử nghiệm.'));
    }
  };

  const saveModal = async () => {
    setFormError(null);
    if (modalMode === 'create') {
      const qty = Number(form.testQuantity);
      if (!form.productId || !form.name.trim() || !Number.isInteger(qty) || qty < 1) {
        setFormError('Vui lòng nhập tên chiến dịch, sản phẩm và số lượng thử >= 1.');
        return;
      }
      if (!form.testBudget.trim() || !form.costPerUnit.trim()) {
        setFormError('Vui lòng nhập ngân sách thử nghiệm và giá vốn/đơn vị.');
        return;
      }
      setSaving(true);
      try {
        await adminAnalyticsApi.createTest({
          productId: form.productId,
          name: form.name.trim(),
          testBudget: form.testBudget.trim(),
          testQuantity: qty,
          costPerUnit: form.costPerUnit.trim(),
          startDate: fromDateTimeLocal(form.startDate) || new Date().toISOString(),
          seasonId: optionalString(form.seasonId),
        });
        setModalMode(null);
        reload();
      } catch (err) {
        setFormError(getAdminErrorMessage(err, 'Không thể tạo chiến dịch bán thử.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (modalMode === 'edit' && selected) {
      setSaving(true);
      try {
        await adminAnalyticsApi.updateTest(selected.id, {
          name: optionalString(form.name),
          testBudget: optionalString(form.testBudget),
          testQuantity: form.testQuantity.trim() !== '' ? Number(form.testQuantity) : undefined,
          costPerUnit: optionalString(form.costPerUnit),
          soldQuantity: form.soldQuantity.trim() !== '' ? Number(form.soldQuantity) : undefined,
          revenue: optionalString(form.revenue),
          profit: optionalString(form.profit),
          status: form.status,
          endDate: fromDateTimeLocal(form.endDate),
          conclusions: optionalString(form.conclusions),
        });
        setModalMode(null);
        reload();
      } catch (err) {
        setFormError(getAdminErrorMessage(err, 'Không thể cập nhật chiến dịch bán thử.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (modalMode === 'sale' && selected) {
      const qty = Number(saleForm.quantity);
      if (!Number.isInteger(qty) || qty < 1 || !(Number(saleForm.salePrice) > 0)) {
        setFormError('Số lượng bán (>= 1) và giá bán mỗi đơn vị (> 0) là bắt buộc.');
        return;
      }
      setSaving(true);
      try {
        await adminAnalyticsApi.recordTestSale(selected.id, {
          quantity: qty,
          salePrice: saleForm.salePrice.trim(),
        });
        setModalMode(null);
        reload();
      } catch (err) {
        setFormError(getAdminErrorMessage(err, 'Không thể ghi nhận doanh số bán thử.'));
      } finally {
        setSaving(false);
      }
      return;
    }

    if (modalMode === 'mark' && selected) {
      setSaving(true);
      try {
        const conclusion = optionalString(markConclusions);
        if (markTarget === 'success') {
          await adminAnalyticsApi.markTestSuccess(selected.id, conclusion);
        } else if (markTarget === 'failed') {
          await adminAnalyticsApi.markTestFailed(selected.id, conclusion);
        } else {
          await adminAnalyticsApi.markTestScale(selected.id, conclusion);
        }
        setModalMode(null);
        reload();
      } catch (err) {
        setFormError(getAdminErrorMessage(err, 'Không thể chốt trạng thái chiến dịch.'));
      } finally {
        setSaving(false);
      }
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminAnalyticsApi.removeTest(deleting.id);
      setDeleting(null);
      reload();
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể xóa chiến dịch bán thử.'));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Bán thử sản phẩm</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Chạy thử nghiệm lô sản phẩm mới, ghi nhận doanh số khi đang thử và đánh giá hiệu quả để mở rộng.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          Tạo chiến dịch thử
        </Button>
      </header>

      <section className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4">
        <AdminSelectField
          label="Lọc theo sản phẩm"
          value={filterProductId}
          onChange={(e) => {
            beginRequest();
            setFilterProductId(e.target.value);
          }}
          options={[
            { label: 'Tất cả sản phẩm', value: '' },
            ...products.map((p) => ({ label: p.name, value: p.id })),
          ]}
          className="min-w-64"
        />
      </section>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : tests.length === 0 ? (
        <AdminEmpty title="Chưa có chiến dịch bán thử nào" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[980px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Chiến dịch / SP</th>
                <th className="px-4 py-3 text-right font-semibold">Đã bán / SL thử</th>
                <th className="px-4 py-3 text-right font-semibold">Ngân sách</th>
                <th className="px-4 py-3 text-right font-semibold">Doanh thu / LN</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tests.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-bold text-[#DCE4F8]">{t.name}</div>
                    <div className="text-[11px] text-[#94A3B8]">{productName(t.productId)}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">
                    {t.soldQuantity}/{t.testQuantity}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[#94A3B8]">
                    {formatCurrency(t.testBudget)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    <div className="text-sky-300">{formatCurrency(t.revenue)}</div>
                    <div className="text-[11px] text-emerald-300">{formatCurrency(t.profit)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={testTone(t.status)} label={labelOf(TEST_CAMPAIGN_STATUS_LABELS, t.status)} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap justify-end gap-2">
                      {t.status === 'TESTING' && (
                        <button
                          type="button"
                          onClick={() => void openTest(t, 'sale')}
                          className="text-[12px] font-bold text-amber-300 hover:underline cursor-pointer"
                        >
                          Ghi bán
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void openTest(t, 'evaluate')}
                        className="text-[12px] font-bold text-purple-300 hover:underline cursor-pointer"
                      >
                        Đánh giá
                      </button>
                      <button
                        type="button"
                        onClick={() => void openTest(t, 'mark', 'success')}
                        className="text-[12px] font-bold text-emerald-300 hover:underline cursor-pointer"
                      >
                        Đạt
                      </button>
                      <button
                        type="button"
                        onClick={() => void openTest(t, 'mark', 'scale')}
                        className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                      >
                        Mở rộng
                      </button>
                      <button
                        type="button"
                        onClick={() => void openTest(t, 'mark', 'failed')}
                        className="text-[12px] font-bold text-rose-300 hover:underline cursor-pointer"
                      >
                        Thất bại
                      </button>
                      <button
                        type="button"
                        onClick={() => void openTest(t, 'detail')}
                        className="text-[12px] font-bold text-[#DCE4F8] hover:underline cursor-pointer"
                      >
                        Xem
                      </button>
                      <button
                        type="button"
                        onClick={() => void openTest(t, 'edit')}
                        className="text-[12px] font-bold text-[#35FFB1] hover:underline cursor-pointer"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(t)}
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
            ? 'Tạo chiến dịch bán thử'
            : modalMode === 'edit'
              ? `Sửa chiến dịch: ${selected?.name}`
              : modalMode === 'sale'
                ? `Ghi nhận doanh số: ${selected?.name}`
                : modalMode === 'evaluate'
                  ? `Đánh giá hiệu quả: ${selected?.name}`
                  : modalMode === 'mark'
                    ? `Chốt trạng thái (${markTarget === 'success' ? 'Thành công' : markTarget === 'scale' ? 'Mở rộng' : 'Thất bại'}): ${selected?.name}`
                    : `Chi tiết: ${selected?.name}`
        }
        onClose={() => {
          if (!saving) setModalMode(null);
        }}
        footer={
          modalMode === 'detail' || modalMode === 'evaluate' ? undefined : (
            <>
              <Button variant="secondary" size="sm" onClick={() => setModalMode(null)} disabled={saving}>
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveModal()} disabled={saving}>
                {saving ? 'Đang xử lý...' : 'Lưu'}
              </Button>
            </>
          )
        }
      >
        {formError && <p className="mb-3 text-[13px] font-semibold text-[#FF5C5C]">{formError}</p>}

        {modalMode === 'detail' && selected ? (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: selected.id },
              { label: 'Tên', value: selected.name },
              { label: 'Sản phẩm', value: productName(selected.productId) },
              { label: 'Trạng thái', value: labelOf(TEST_CAMPAIGN_STATUS_LABELS, selected.status) },
              { label: 'Ngân sách thử', value: formatCurrency(selected.testBudget) },
              { label: 'SL thử / Đã bán', value: `${selected.testQuantity} / ${selected.soldQuantity}` },
              { label: 'Giá vốn / SP', value: formatCurrency(selected.costPerUnit) },
              { label: 'Doanh thu / Lợi nhuận', value: `${formatCurrency(selected.revenue)} / ${formatCurrency(selected.profit)}` },
              { label: 'Bắt đầu', value: formatDateTime(selected.startDate) },
              { label: 'Kết thúc', value: selected.endDate ? formatDateTime(selected.endDate) : null },
              { label: 'Kết luận', value: selected.conclusions },
            ]}
          />
        ) : modalMode === 'evaluate' ? (
          evaluation ? (
            <AdminDetailGrid
              items={[
                { label: 'Tỷ lệ bán', value: `${evaluation.performanceMetrics.soldPercentage}%` },
                { label: 'Biên lợi nhuận', value: `${evaluation.performanceMetrics.profitMargin}%` },
                { label: 'Tỷ suất sinh lời (ROI)', value: `${evaluation.performanceMetrics.roi}%` },
                { label: 'Điểm hòa vốn', value: evaluation.performanceMetrics.breakEven },
                {
                  label: 'Khuyến nghị hệ thống',
                  value: labelOf(TEST_CAMPAIGN_STATUS_LABELS, evaluation.performanceMetrics.recommendation),
                },
              ]}
            />
          ) : (
            <p className="text-xs text-[#94A3B8]">Đang tính toán đánh giá...</p>
          )
        ) : modalMode === 'sale' ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AdminField
              label="Số lượng bán (>= 1)"
              type="number"
              min={1}
              value={saleForm.quantity}
              disabled={saving}
              onChange={(e) => setSaleForm((s) => ({ ...s, quantity: e.target.value }))}
            />
            <AdminField
              label="Giá bán mỗi đơn vị (chuỗi VND)"
              value={saleForm.salePrice}
              disabled={saving}
              onChange={(e) => setSaleForm((s) => ({ ...s, salePrice: e.target.value }))}
            />
          </div>
        ) : modalMode === 'mark' ? (
          <AdminTextAreaField
            label="Kết luận / ghi chú (tùy chọn)"
            value={markConclusions}
            disabled={saving}
            onChange={(e) => setMarkConclusions(e.target.value)}
            placeholder="Ghi nhận kết luận sau chiến dịch thử..."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {modalMode === 'create' && (
              <>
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
              </>
            )}
            <AdminField
              label="Tên chiến dịch"
              value={form.name}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
            <AdminField
              label="Ngân sách thử"
              value={form.testBudget}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, testBudget: e.target.value }))}
            />
            <AdminField
              label="Số lượng thử (>= 1)"
              type="number"
              min={1}
              value={form.testQuantity}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, testQuantity: e.target.value }))}
            />
            <AdminField
              label="Giá vốn mỗi sản phẩm"
              value={form.costPerUnit}
              disabled={saving}
              onChange={(e) => setForm((f) => ({ ...f, costPerUnit: e.target.value }))}
            />
            {modalMode === 'create' ? (
              <AdminField
                label="Ngày bắt đầu"
                type="datetime-local"
                value={form.startDate}
                disabled={saving}
                onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
              />
            ) : (
              <>
                <AdminField
                  label="Đã bán"
                  type="number"
                  min={0}
                  value={form.soldQuantity}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, soldQuantity: e.target.value }))}
                />
                <AdminField
                  label="Doanh thu"
                  value={form.revenue}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, revenue: e.target.value }))}
                />
                <AdminField
                  label="Lợi nhuận"
                  value={form.profit}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, profit: e.target.value }))}
                />
                <AdminSelectField
                  label="Trạng thái"
                  value={form.status}
                  disabled={saving}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, status: e.target.value as TestCampaignStatus }))
                  }
                  options={TEST_STATUSES.map((s) => ({ label: labelOf(TEST_CAMPAIGN_STATUS_LABELS, s), value: s }))}
                />
                <AdminField
                  label="Ngày kết thúc"
                  type="datetime-local"
                  value={form.endDate}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
                <AdminTextAreaField
                  className="md:col-span-2"
                  label="Kết luận"
                  value={form.conclusions}
                  disabled={saving}
                  onChange={(e) => setForm((f) => ({ ...f, conclusions: e.target.value }))}
                />
              </>
            )}
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={deleting !== null}
        title="Xóa chiến dịch bán thử"
        description={`Xác nhận xóa chiến dịch "${deleting?.name}"?`}
        confirmLabel="Xóa"
        loading={deleteLoading}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
