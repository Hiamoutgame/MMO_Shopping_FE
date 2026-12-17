import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowsClockwise, CalendarBlank, Clock } from '@phosphor-icons/react';
import { adminCommerceApi, adminSystemApi } from '../../common/apis/adminApi';
import type {
  AdminOrderDto,
  DashboardOverviewDto,
  ReportSummaryDto,
} from '../../common/models/admin';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatCurrency, formatDate, formatDateTime } from '../../common/libs/formatter';
import { INVENTORY_STATUS_LABELS, labelOf, ORDER_STATUS_LABELS } from '../../common/libs/labels';
import {
  DonutChart,
  HorizontalBarList,
  TrendAreaChart,
  type DonutSegment,
  type TrendPoint,
} from '../../components/AdminCharts/AdminCharts';
import { AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const SYSTEM_TIMEZONE = 'Asia/Ho_Chi_Minh';
const SYSTEM_TIMEZONE_LABEL = 'Asia/Ho_Chi_Minh (UTC+7)';

type ReportPresetKey = 'today' | '7d' | '30d' | 'month' | '90d';

const REPORT_PRESETS: { key: ReportPresetKey; label: string }[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7d', label: '7 ngày qua' },
  { key: '30d', label: '30 ngày qua' },
  { key: 'month', label: 'Tháng này' },
  { key: '90d', label: '90 ngày qua' },
];

const ORDER_STATUS_COLORS: Record<string, string> = {
  COMPLETED: '#10B981',
  PROCESSING: '#0EA5E9',
  PENDING: '#F59E0B',
  PARTIALLY_REFUNDED: '#A855F7',
  REFUNDED: '#EC4899',
  CANCELLED: '#64748B',
};

const INVENTORY_STATUS_COLORS: Record<string, string> = {
  AVAILABLE: '#10B981',
  RESERVED: '#F59E0B',
  SOLD: '#0EA5E9',
  VOID: '#64748B',
};

function getVietnamDayParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SYSTEM_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
  };
}

function buildPresetRange(preset: ReportPresetKey): { from: string; to: string } {
  const now = new Date();
  const to = now.toISOString();

  if (preset === 'today') {
    const { year, month, day } = getVietnamDayParts(now);
    const pad = (n: number) => String(n).padStart(2, '0');
    const startOfTodayVn = new Date(`${year}-${pad(month)}-${pad(day)}T00:00:00+07:00`);
    return { from: startOfTodayVn.toISOString(), to };
  }

  if (preset === 'month') {
    const { year, month } = getVietnamDayParts(now);
    const pad = (n: number) => String(n).padStart(2, '0');
    const startOfMonthVn = new Date(`${year}-${pad(month)}-01T00:00:00+07:00`);
    return { from: startOfMonthVn.toISOString(), to };
  }

  const days = preset === '7d' ? 7 : preset === '90d' ? 90 : 30;
  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
  return { from, to };
}

function toVnDateKey(input: string | Date): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SYSTEM_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<DashboardOverviewDto | null>(null);
  const [recentOrders, setRecentOrders] = useState<AdminOrderDto[]>([]);
  const [trendMetric, setTrendMetric] = useState<'revenue' | 'orders'>('revenue');

  const [activePreset, setActivePreset] = useState<ReportPresetKey>('30d');
  const [report, setReport] = useState<ReportSummaryDto | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const { loading, setLoading, error, setError, reloadKey, reload } = useAdminRequestState();

  const loadPresetReport = useCallback(async (preset: ReportPresetKey) => {
    setActivePreset(preset);
    setReportLoading(true);
    setReportError(null);
    try {
      const { from, to } = buildPresetRange(preset);
      const res = await adminSystemApi.reportsSummary({
        from,
        to,
        timezone: SYSTEM_TIMEZONE,
      });
      setReport(res.summaryReport);
    } catch (err) {
      setReportError(getAdminErrorMessage(err, 'Không thể tải báo cáo tổng hợp.'));
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const defaultRange = buildPresetRange('30d');
    Promise.all([
      adminSystemApi.dashboardOverview(),
      adminCommerceApi.orders({ page: 1, pageSize: 100 }).catch(() => ({ items: [] as AdminOrderDto[] })),
      adminSystemApi
        .reportsSummary({
          from: defaultRange.from,
          to: defaultRange.to,
          timezone: SYSTEM_TIMEZONE,
        })
        .catch(() => null),
    ])
      .then(([overviewRes, ordersRes, reportRes]) => {
        if (cancelled) return;
        setOverview(overviewRes.overview);
        setRecentOrders(ordersRes.items ?? []);
        if (reportRes) {
          setReport(reportRes.summaryReport);
          setActivePreset('30d');
        }
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải tổng quan.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey, setError, setLoading]);

  const dailyTrendPoints = useMemo<TrendPoint[]>(() => {
    const days = 14;
    const now = new Date();
    const buckets = new Map<string, { revenue: number; orders: number; label: string; fullLabel: string }>();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = toVnDateKey(d);
      const [, m, day] = key.split('-');
      buckets.set(key, {
        revenue: 0,
        orders: 0,
        label: `${day}/${m}`,
        fullLabel: `${day}/${m}/${key.slice(0, 4)}`,
      });
    }

    for (const order of recentOrders) {
      const key = toVnDateKey(order.placedAt);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.orders += 1;
      if (order.paymentStatus === 'PAID' || order.paymentStatus === 'REFUNDED') {
        const net = Math.max(0, Number(order.totalAmount) - Number(order.refundedAmount || 0));
        bucket.revenue += Number.isFinite(net) ? net : 0;
      }
    }

    return Array.from(buckets.values()).map((b) => ({
      label: b.label,
      fullLabel: b.fullLabel,
      value: trendMetric === 'revenue' ? b.revenue : b.orders,
      formattedValue:
        trendMetric === 'revenue' ? formatCurrency(b.revenue) : `${b.orders} đơn hàng`,
      secondaryText:
        trendMetric === 'revenue' ? `${b.orders} đơn hàng` : `Doanh thu ${formatCurrency(b.revenue)}`,
    }));
  }, [recentOrders, trendMetric]);

  if (loading) return <AdminLoading />;
  if (error || !overview) {
    return <AdminError message={error ?? undefined} onRetry={reload} />;
  }

  const last30 = overview.last30Days;
  const last24 = overview.last24Hours;

  const orderStatusSegments: DonutSegment[] = Object.entries(last30.orders.byStatus).map(
    ([status, count]) => ({
      key: status,
      label: labelOf(ORDER_STATUS_LABELS, status),
      value: count,
      color: ORDER_STATUS_COLORS[status] ?? '#38BDF8',
    }),
  );

  const inventorySegments: DonutSegment[] = Object.entries(overview.current.inventory.byStatus).map(
    ([status, count]) => ({
      key: status,
      label: labelOf(INVENTORY_STATUS_LABELS, status),
      value: count,
      color: INVENTORY_STATUS_COLORS[status] ?? '#38BDF8',
    }),
  );

  const availableStock = overview.current.inventory.byStatus['AVAILABLE'] ?? 0;
  const activeOrdersCount = overview.current.orders.pending + overview.current.orders.processing;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Tổng quan vận hành</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Biểu đồ doanh thu, đơn hàng, tồn kho và báo cáo tổng hợp tự động theo giờ Việt Nam.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0C101CEE] px-3 py-1.5 font-mono text-[11px] text-[#94A3B8]">
            <Clock size={14} className="text-sky-400" />
            {SYSTEM_TIMEZONE_LABEL}
          </span>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0C101CEE] px-3 py-1.5 text-[12px] font-semibold text-[#DCE4F8] transition-colors hover:border-sky-400/40 hover:text-white"
          >
            <ArrowsClockwise size={14} />
            Làm mới
          </button>
        </div>
      </header>

      {/* Compact 4-KPI Strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] px-4 py-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#7c8eb5]">
              Doanh thu ròng (30d)
            </span>
            <span className="rounded bg-sky-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300">
              24h: {formatCurrency(last24.revenue.net)}
            </span>
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-tight text-white">
            {formatCurrency(last30.revenue.net)}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] px-4 py-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#7c8eb5]">
              Đơn hàng (30d)
            </span>
            <span className="rounded bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              Đang chờ: {activeOrdersCount}
            </span>
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-tight text-white">
            {last30.orders.total}{' '}
            <span className="text-[12px] font-medium text-[#94A3B8]">
              ({last30.orders.paid} đã thanh toán)
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] px-4 py-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#7c8eb5]">
              Thành viên
            </span>
            <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
              +{last24.users.new} (24h)
            </span>
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-tight text-white">
            {overview.current.users.total}{' '}
            <span className="text-[12px] font-medium text-[#94A3B8]">
              (+{last30.users.new} / 30d)
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] px-4 py-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.4px] text-[#7c8eb5]">
              Kho sẵn sàng
            </span>
            <span className="rounded bg-purple-400/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-purple-300">
              Tổng: {overview.current.inventory.total}
            </span>
          </div>
          <div className="mt-1.5 text-[22px] font-extrabold leading-tight text-white">
            {availableStock}
          </div>
        </div>
      </section>

      {/* Primary Charts Row */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-bold text-white">Xu hướng 14 ngày gần nhất</h2>
              <p className="text-[12px] text-[#7c8eb5]">
                Thống kê theo ngày (múi giờ {SYSTEM_TIMEZONE})
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-white/10 bg-[#070B14] p-0.5">
              <button
                type="button"
                onClick={() => setTrendMetric('revenue')}
                className={`rounded-md px-3 py-1 text-[12px] font-semibold transition-colors ${
                  trendMetric === 'revenue'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Doanh thu
              </button>
              <button
                type="button"
                onClick={() => setTrendMetric('orders')}
                className={`rounded-md px-3 py-1 text-[12px] font-semibold transition-colors ${
                  trendMetric === 'orders'
                    ? 'bg-violet-500/20 text-violet-300'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Số đơn hàng
              </button>
            </div>
          </div>
          <TrendAreaChart
            points={dailyTrendPoints}
            accentColor={trendMetric === 'revenue' ? '#0EA5E9' : '#8B5CF6'}
          />
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] p-5 lg:col-span-5">
          <div className="mb-4">
            <h2 className="text-[14px] font-bold text-white">Trạng thái đơn hàng (30 ngày)</h2>
            <p className="text-[12px] text-[#7c8eb5]">Tỉ lệ hoàn tất và các trạng thái xử lý</p>
          </div>
          <DonutChart
            segments={orderStatusSegments}
            centerValue={last30.orders.total}
            centerLabel="Tổng đơn"
          />
        </div>
      </section>

      {/* Auto-configured Summary Report */}
      <section className="rounded-xl border border-white/10 bg-[#0C101CEE] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-bold text-white">Báo cáo tổng hợp</h2>
            <p className="mt-0.5 text-[12px] text-[#7c8eb5]">
              Hệ thống tự động cấu hình mốc thời gian theo múi giờ Việt Nam ({SYSTEM_TIMEZONE}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-white/10 bg-[#070B14] p-1">
            {REPORT_PRESETS.map((preset) => {
              const isActive = activePreset === preset.key;
              return (
                <button
                  key={preset.key}
                  type="button"
                  disabled={reportLoading}
                  onClick={() => void loadPresetReport(preset.key)}
                  className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-sky-500/20 text-sky-300 shadow-sm'
                      : 'text-[#94A3B8] hover:bg-white/5 hover:text-white'
                  } disabled:opacity-60`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {report && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-[#DCE4F8]">
              <CalendarBlank size={13} className="text-sky-400" />
              {formatDate(report.period.from)} — {formatDate(report.period.to)}
            </span>
            <span className="font-mono text-[11px] text-[#7c8eb5]">
              Múi giờ hệ thống: {report.period.timezone}
            </span>
          </div>
        )}

        {reportError && (
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-[13px] text-rose-200">
            {reportError}
          </div>
        )}

        {reportLoading && !report && (
          <div className="mt-4 py-8 text-center text-[13px] text-[#7c8eb5]">
            Đang tổng hợp dữ liệu báo cáo...
          </div>
        )}

        {report && (
          <div className={`mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 ${reportLoading ? 'opacity-60' : ''}`}>
            <div className="rounded-lg border border-white/10 bg-[#070B14]/70 p-4 lg:col-span-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[13px] font-bold text-white">Cơ cấu doanh thu kỳ báo cáo</span>
                <span className="font-mono text-[11px] text-sky-300">
                  Ròng: {formatCurrency(report.revenue.net)}
                </span>
              </div>
              <HorizontalBarList
                items={[
                  {
                    key: 'gross',
                    label: 'Tổng thu (Gross)',
                    value: Number(report.revenue.gross) || 0,
                    displayValue: formatCurrency(report.revenue.gross),
                    color: '#38BDF8',
                  },
                  {
                    key: 'net',
                    label: 'Doanh thu ròng (Net)',
                    value: Number(report.revenue.net) || 0,
                    displayValue: formatCurrency(report.revenue.net),
                    color: '#10B981',
                  },
                  {
                    key: 'refunded',
                    label: 'Đã hoàn tiền',
                    value: Number(report.revenue.refunded) || 0,
                    displayValue: formatCurrency(report.revenue.refunded),
                    color: '#F43F5E',
                  },
                ]}
              />
            </div>

            <div className="rounded-lg border border-white/10 bg-[#070B14]/70 p-4 lg:col-span-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[13px] font-bold text-white">Hoạt động trong kỳ</span>
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  {report.orders.paid}/{report.orders.total} đơn đã thanh toán
                </span>
              </div>
              <HorizontalBarList
                items={[
                  {
                    key: 'orders',
                    label: 'Tổng đơn hàng',
                    value: report.orders.total,
                    displayValue: `${report.orders.total} đơn`,
                    color: '#8B5CF6',
                  },
                  {
                    key: 'newUsers',
                    label: 'Thành viên mới',
                    value: report.users.new,
                    displayValue: `${report.users.new} người`,
                    color: '#10B981',
                  },
                  {
                    key: 'views',
                    label: 'Lượt xem sản phẩm',
                    value: report.productViews.total,
                    displayValue: `${report.productViews.total} lượt`,
                    color: '#F59E0B',
                  },
                ]}
              />
            </div>
          </div>
        )}
      </section>

      {/* Secondary Charts Row: Inventory & Product Views */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] p-5">
          <div className="mb-4">
            <h2 className="text-[14px] font-bold text-white">Cơ cấu tồn kho hiện tại</h2>
            <p className="text-[12px] text-[#7c8eb5]">Phân bổ tài khoản trong kho theo trạng thái</p>
          </div>
          <DonutChart
            segments={inventorySegments}
            centerValue={overview.current.inventory.total}
            centerLabel="Tổng kho"
          />
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0C101CEE] p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-bold text-white">Lưu lượng xem sản phẩm (30 ngày)</h2>
              <p className="text-[12px] text-[#7c8eb5]">
                Tổng {last30.productViews.total} lượt (24h qua: {last24.productViews.total})
              </p>
            </div>
          </div>
          <HorizontalBarList
            items={[
              {
                key: 'auth-30d',
                label: 'Người dùng đã đăng nhập (30d)',
                value: last30.productViews.authenticated,
                displayValue: `${last30.productViews.authenticated} lượt`,
                color: '#0EA5E9',
              },
              {
                key: 'anon-30d',
                label: 'Khách truy cập ẩn danh (30d)',
                value: last30.productViews.anonymous,
                displayValue: `${last30.productViews.anonymous} lượt`,
                color: '#6366F1',
              },
              {
                key: 'auth-24h',
                label: 'Đã đăng nhập (24h qua)',
                value: last24.productViews.authenticated,
                displayValue: `${last24.productViews.authenticated} lượt`,
                color: '#10B981',
              },
              {
                key: 'anon-24h',
                label: 'Ẩn danh (24h qua)',
                value: last24.productViews.anonymous,
                displayValue: `${last24.productViews.anonymous} lượt`,
                color: '#F59E0B',
              },
            ]}
          />
        </div>
      </section>

      <footer className="text-[11px] text-[#566079]">
        Cập nhật lúc {formatDateTime(new Date())}
      </footer>
    </div>
  );
}
