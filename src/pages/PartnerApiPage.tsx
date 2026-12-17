import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowClockwise,
  ArrowLeft,
  DownloadSimple,
  Key,
  Lifebuoy,
  Plus,
  ShieldCheck,
} from '@phosphor-icons/react';
import { mePartnerApi } from '../common/apis/partnerApi';
import { APP_CONSTANTS } from '../common/const/app';
import {
  fromDateTimeLocal,
  getAdminErrorMessage,
  parseLines,
} from '../common/libs/adminForm';
import { booleanTone, orderStatusTone } from '../common/libs/adminStatus';
import { formatCurrency, formatDateTime } from '../common/libs/formatter';
import {
  labelOf,
  ORDER_PAYMENT_STATUS_LABELS,
  ORDER_STATUS_LABELS,
} from '../common/libs/labels';
import type { OrderStatus } from '../common/models/admin';
import {
  PARTNER_SCOPE_LABELS,
  type MyPartnerAccessDto,
  type MyPartnerApiKeyDto,
  type PartnerKeyStatus,
  type PartnerOpenApiSpec,
  type PartnerOrderDto,
  type PartnerRequestLogDto,
  type PartnerScope,
} from '../common/models/partner';
import {
  AdminField,
  AdminSelectField,
  AdminTextAreaField,
} from '../components/AdminForm/AdminForm';
import { AdminModal } from '../components/AdminModal/AdminModal';
import { AdminEmpty, AdminError, AdminLoading } from '../components/AdminState/AdminState';
import { Button } from '../components/Button/Button';
import { ConfirmDialog } from '../components/ConfirmDialog/ConfirmDialog';
import { CopyableField } from '../components/CopyableField/CopyableField';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { Pagination } from '../components/Pagination/Pagination';
import { ShortId } from '../components/ShortId/ShortId';
import { StatusBadge, type StatusTone } from '../components/StatusBadge/StatusBadge';

type PortalTab = 'keys' | 'whitelist' | 'activity' | 'docs';
type ActivitySubTab = 'orders' | 'logs';

const PAGE_SIZE = 15;

const KEY_STATUS_LABELS: Record<PartnerKeyStatus, string> = {
  ACTIVE: 'Đang hoạt động',
  REVOKED: 'Đã thu hồi',
  EXPIRED: 'Hết hạn',
};

function keyStatusTone(status: PartnerKeyStatus): StatusTone {
  switch (status) {
    case 'ACTIVE':
      return 'green';
    case 'REVOKED':
      return 'red';
    case 'EXPIRED':
      return 'amber';
  }
}

function logStatusTone(statusCode: number): StatusTone {
  if (statusCode >= 200 && statusCode < 300) return 'green';
  if (statusCode >= 400 && statusCode < 500) return 'amber';
  if (statusCode >= 500) return 'red';
  return 'gray';
}

export default function PartnerApiPage() {
  const [activeTab, setActiveTab] = useState<PortalTab>('keys');
  const [activityTab, setActivityTab] = useState<ActivitySubTab>('orders');

  // Overview: access + keys
  const [access, setAccess] = useState<MyPartnerAccessDto | null>(null);
  const [keys, setKeys] = useState<MyPartnerApiKeyDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Whitelist state
  const [whitelistText, setWhitelistText] = useState('');
  const [whitelistSaving, setWhitelistSaving] = useState(false);
  const [whitelistMessage, setWhitelistMessage] = useState<string | null>(null);
  const [whitelistError, setWhitelistError] = useState<string | null>(null);

  // Create key modal
  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [keyScopes, setKeyScopes] = useState<PartnerScope[]>([]);
  const [keyExpiresAt, setKeyExpiresAt] = useState('');
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Plaintext key reveal modal (shown once on create/rotate)
  const [revealedKey, setRevealedKey] = useState<{
    title: string;
    apiKey: string;
    keyPrefix: string;
  } | null>(null);

  // Rotate / Revoke confirm dialogs
  const [rotateTarget, setRotateTarget] = useState<MyPartnerApiKeyDto | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<MyPartnerApiKeyDto | null>(null);
  const [keyActionLoading, setKeyActionLoading] = useState(false);
  const [keyActionError, setKeyActionError] = useState<string | null>(null);

  // Orders state
  const [orders, setOrders] = useState<PartnerOrderDto[]>([]);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersTotalPages, setOrdersTotalPages] = useState(1);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [orderRefFilter, setOrderRefFilter] = useState('');
  const [ordersLoadedOnce, setOrdersLoadedOnce] = useState(false);

  // Request logs state
  const [logs, setLogs] = useState<PartnerRequestLogDto[]>([]);
  const [logsPage, setLogsPage] = useState(1);
  const [logsTotalPages, setLogsTotalPages] = useState(1);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);
  const [logStatusCodeFilter, setLogStatusCodeFilter] = useState('ALL');
  const [logsLoadedOnce, setLogsLoadedOnce] = useState(false);

  // OpenAPI docs state
  const [docsSpec, setDocsSpec] = useState<PartnerOpenApiSpec | null>(null);
  const [docsLoading, setDocsLoading] = useState(false);
  const [docsError, setDocsError] = useState<string | null>(null);
  const [docsLoadedOnce, setDocsLoadedOnce] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accessRes, keysRes] = await Promise.all([
        mePartnerApi.getAccess(),
        mePartnerApi.listKeys(),
      ]);
      setAccess(accessRes.access);
      setKeys(keysRes.items);
      setWhitelistText(accessRes.access.ipWhitelist.join('\n'));
    } catch (err) {
      setError(getAdminErrorMessage(err, 'Không thể tải thông tin Partner API.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      try {
        const [accessRes, keysRes] = await Promise.all([
          mePartnerApi.getAccess(),
          mePartnerApi.listKeys(),
        ]);
        if (!mounted) return;
        setAccess(accessRes.access);
        setKeys(keysRes.items);
        setWhitelistText(accessRes.access.ipWhitelist.join('\n'));
        setError(null);
      } catch (err) {
        if (!mounted) return;
        setError(getAdminErrorMessage(err, 'Không thể tải thông tin Partner API.'));
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const loadOrders = useCallback(
    async (page: number, status: 'ALL' | OrderStatus, partnerReference: string) => {
      setOrdersLoading(true);
      setOrdersError(null);
      try {
        const res = await mePartnerApi.listOrders({
          page,
          pageSize: PAGE_SIZE,
          ...(status !== 'ALL' ? { status } : {}),
          ...(partnerReference.trim() ? { partnerReference: partnerReference.trim() } : {}),
        });
        setOrders(res.items);
        setOrdersTotalPages(Math.max(1, res.totalPages));
        setOrdersLoadedOnce(true);
      } catch (err) {
        setOrdersError(getAdminErrorMessage(err, 'Không thể tải đơn hàng qua Partner API.'));
      } finally {
        setOrdersLoading(false);
      }
    },
    []
  );

  const loadLogs = useCallback(async (page: number, statusCode: string) => {
    setLogsLoading(true);
    setLogsError(null);
    try {
      const parsedCode = statusCode !== 'ALL' ? Number(statusCode) : undefined;
      const res = await mePartnerApi.listLogs({
        page,
        pageSize: PAGE_SIZE,
        ...(parsedCode && Number.isFinite(parsedCode) ? { statusCode: parsedCode } : {}),
      });
      setLogs(res.items);
      setLogsTotalPages(Math.max(1, res.totalPages));
      setLogsLoadedOnce(true);
    } catch (err) {
      setLogsError(getAdminErrorMessage(err, 'Không thể tải nhật ký request Partner API.'));
    } finally {
      setLogsLoading(false);
    }
  }, []);

  const loadDocs = useCallback(async () => {
    setDocsLoading(true);
    setDocsError(null);
    try {
      const spec = await mePartnerApi.getDocs();
      setDocsSpec(spec);
      setDocsLoadedOnce(true);
    } catch (err) {
      setDocsError(getAdminErrorMessage(err, 'Không thể tải tài liệu OpenAPI.'));
    } finally {
      setDocsLoading(false);
    }
  }, []);

  const handleSelectTab = (tab: PortalTab) => {
    setActiveTab(tab);
    if (tab === 'activity') {
      if (activityTab === 'orders' && !ordersLoadedOnce && !ordersLoading) {
        void loadOrders(ordersPage, orderStatusFilter, orderRefFilter);
      } else if (activityTab === 'logs' && !logsLoadedOnce && !logsLoading) {
        void loadLogs(logsPage, logStatusCodeFilter);
      }
    } else if (tab === 'docs' && !docsLoadedOnce && !docsLoading) {
      void loadDocs();
    }
  };

  const handleSelectActivitySubTab = (sub: ActivitySubTab) => {
    setActivityTab(sub);
    if (sub === 'orders' && !ordersLoadedOnce && !ordersLoading) {
      void loadOrders(ordersPage, orderStatusFilter, orderRefFilter);
    } else if (sub === 'logs' && !logsLoadedOnce && !logsLoading) {
      void loadLogs(logsPage, logStatusCodeFilter);
    }
  };

  const openCreateModal = () => {
    setKeyName('');
    setKeyScopes(access?.allowedScopes ?? []);
    setKeyExpiresAt('');
    setCreateError(null);
    setCreateOpen(true);
  };

  const toggleCreateScope = (scope: PartnerScope) => {
    setKeyScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope]
    );
  };

  const handleCreateKey = async () => {
    const trimmedName = keyName.trim();
    if (trimmedName.length < 2) {
      setCreateError('Tên API Key cần tối thiểu 2 ký tự.');
      return;
    }
    if (keyScopes.length === 0) {
      setCreateError('Chọn ít nhất 1 quyền (scope) cho API Key.');
      return;
    }
    const isoExpires = fromDateTimeLocal(keyExpiresAt);

    setCreateSubmitting(true);
    setCreateError(null);
    try {
      const res = await mePartnerApi.createKey({
        name: trimmedName,
        scopes: keyScopes,
        ...(isoExpires ? { expiresAt: isoExpires } : {}),
      });
      setCreateOpen(false);
      setRevealedKey({
        title: `Đã tạo API Key "${res.key.name}"`,
        apiKey: res.apiKey,
        keyPrefix: res.key.keyPrefix,
      });
      await loadOverview();
    } catch (err) {
      setCreateError(getAdminErrorMessage(err, 'Không thể tạo API Key.'));
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleRotateKey = async () => {
    if (!rotateTarget) return;
    setKeyActionLoading(true);
    setKeyActionError(null);
    try {
      const res = await mePartnerApi.rotateKey(rotateTarget.id);
      setRotateTarget(null);
      setRevealedKey({
        title: `Đã xoay API Key "${res.key.name}"`,
        apiKey: res.apiKey,
        keyPrefix: res.key.keyPrefix,
      });
      await loadOverview();
    } catch (err) {
      setKeyActionError(getAdminErrorMessage(err, 'Không thể xoay API Key.'));
      setRotateTarget(null);
    } finally {
      setKeyActionLoading(false);
    }
  };

  const handleRevokeKey = async () => {
    if (!revokeTarget) return;
    setKeyActionLoading(true);
    setKeyActionError(null);
    try {
      await mePartnerApi.revokeKey(revokeTarget.id);
      setRevokeTarget(null);
      await loadOverview();
    } catch (err) {
      setKeyActionError(getAdminErrorMessage(err, 'Không thể thu hồi API Key.'));
      setRevokeTarget(null);
    } finally {
      setKeyActionLoading(false);
    }
  };

  const handleSaveWhitelist = async () => {
    const lines = parseLines(whitelistText) ?? [];
    if (lines.length > 50) {
      setWhitelistError('Tối đa 50 dòng IP / CIDR trong danh sách whitelist.');
      setWhitelistMessage(null);
      return;
    }
    setWhitelistSaving(true);
    setWhitelistError(null);
    setWhitelistMessage(null);
    try {
      const res = await mePartnerApi.updateIpWhitelist(lines);
      setAccess(res.access);
      setWhitelistText(res.access.ipWhitelist.join('\n'));
      setWhitelistMessage(
        res.access.ipWhitelist.length > 0
          ? `Đã cập nhật ${res.access.ipWhitelist.length} IP/CIDR được phép truy cập.`
          : 'Đã lưu cấu hình: không giới hạn IP truy cập.'
      );
    } catch (err) {
      setWhitelistError(getAdminErrorMessage(err, 'Không thể cập nhật IP Whitelist.'));
    } finally {
      setWhitelistSaving(false);
    }
  };

  const handleDownloadOpenApiJson = () => {
    if (!docsSpec) return;
    const blob = new Blob([JSON.stringify(docsSpec, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'partner-api-openapi-v1.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const apiOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
  const serverBase = docsSpec?.servers?.[0]?.url ?? '/api/v1/partner';
  const fullPartnerBase = serverBase.startsWith('http')
    ? serverBase
    : `${apiOrigin}${serverBase}`;
  const curlProducts = `curl -sS "${fullPartnerBase}/products" -H "X-API-Key: <YOUR_PARTNER_API_KEY>"`;
  const curlCreateOrder = `curl -sS -X POST "${fullPartnerBase}/orders" -H "X-API-Key: <YOUR_PARTNER_API_KEY>" -H "Content-Type: application/json" -d '{"productVariantId":"<VARIANT_ID>","quantity":1,"partnerReference":"REF-001"}'`;

  return (
    <PageContainer className="py-6 sm:py-8">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to={APP_CONSTANTS.ROUTES.ACCOUNT}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-sky-200"
            >
              <ArrowLeft size={14} weight="bold" />
              <span>Quay lại tài khoản</span>
            </Link>
            <h1 className="mt-2 font-display text-2xl font-black text-[#F8FAFC] sm:text-3xl">
              Tích hợp Partner API V1
            </h1>
            <p className="mt-1 text-sm text-[#8F9BB8]">
              Quản lý API Key B2B, giới hạn IP truy cập, đơn hàng đối tác và tài liệu OpenAPI.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void loadOverview()}
            disabled={loading}
          >
            <ArrowClockwise size={15} weight="bold" />
            <span>Làm mới</span>
          </Button>
        </div>

        {loading ? (
          <AdminLoading />
        ) : error ? (
          <AdminError message={error} onRetry={() => void loadOverview()} />
        ) : !access ? (
          <AdminEmpty
            title="Chưa có thông tin Partner API"
            description="Không tìm thấy cấu hình quyền Partner cho tài khoản hiện tại."
          />
        ) : !access.enabled ? (
          <section className="rounded-2xl border border-amber-400/25 bg-[#0B1020] p-6 shadow-lg">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={22} weight="duotone" className="text-amber-300" />
                  <h2 className="text-lg font-extrabold text-[#F8FAFC]">
                    {access.revokedAt
                      ? 'Quyền truy cập Partner API V1 đang tạm khóa'
                      : 'Tài khoản chưa được cấp quyền Partner API V1'}
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[#94A3B8]">
                  Partner API V1 dành cho đại lý hoặc đối tác tích hợp mua hàng tự động qua API Key
                  (đồng bộ sản phẩm, kiểm tra tồn kho, tạo đơn và nhận tài khoản tự động). Vui lòng
                  gửi yêu cầu hỗ trợ để quản trị viên xét duyệt và mở quyền cho tài khoản của bạn.
                </p>
              </div>
              <Link
                to={APP_CONSTANTS.ROUTES.TICKETS}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-sky-400/35 bg-[#0EA5FF]/15 px-4 text-sm font-bold text-sky-200 transition-colors hover:bg-[#0EA5FF]/25"
              >
                <Lifebuoy size={18} weight="duotone" />
                <span>Mở yêu cầu hỗ trợ</span>
              </Link>
            </div>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Quota & Scope Summary */}
            <section className="rounded-2xl border border-white/10 bg-[#0B1020] p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <p className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
                    Trạng thái quyền
                  </p>
                  <div className="mt-1.5">
                    <StatusBadge
                      label={access.enabled ? 'Đang hoạt động' : 'Tạm khóa'}
                      tone={booleanTone(access.enabled)}
                    />
                  </div>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
                    Giới hạn tốc độ
                  </p>
                  <p className="mt-1 font-mono text-lg font-black text-[#F8FAFC]">
                    {access.rateLimitPerMinute} req/phút
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
                    Số API Key đang bật
                  </p>
                  <p className="mt-1 font-mono text-lg font-black text-[#F8FAFC]">
                    {access.activeKeyCount} / {access.maxActiveKeys}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
                    Ngày cấp quyền
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#DCE4F8]">
                    {access.grantedAt ? formatDateTime(access.grantedAt) : '—'}
                  </p>
                </div>
              </div>

              <div className="mt-4 border-t border-white/10 pt-4">
                <p className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
                  Phạm vi quyền được cấp (Scopes)
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {access.allowedScopes.length === 0 ? (
                    <span className="text-xs text-[#8F9BB8]">Chưa có scope nào được cấp.</span>
                  ) : (
                    access.allowedScopes.map((scope) => (
                      <span
                        key={scope}
                        className="rounded-lg border border-sky-400/25 bg-[#0EA5FF]/10 px-2.5 py-1 font-mono text-xs font-semibold text-sky-200"
                      >
                        {PARTNER_SCOPE_LABELS[scope]}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
              {(
                [
                  { id: 'keys', label: 'API Keys' },
                  { id: 'whitelist', label: 'IP Whitelist' },
                  { id: 'activity', label: 'Đơn hàng & Nhật ký' },
                  { id: 'docs', label: 'Tài liệu OpenAPI' },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                      isActive
                        ? 'border border-[#0EA5FF]/50 bg-[#0EA5FF]/15 text-[#F8FAFC]'
                        : 'border border-white/10 bg-[#0B1020] text-[#8F9BB8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab 1: API Keys */}
            {activeTab === 'keys' && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-[#F8FAFC]">
                      Danh sách API Key ({keys.length})
                    </h2>
                    <p className="text-xs text-[#8F9BB8]">
                      Mỗi lần tạo hoặc xoay key, chuỗi bí mật chỉ hiển thị đúng 1 lần duy nhất.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={openCreateModal}
                    disabled={access.activeKeyCount >= access.maxActiveKeys}
                  >
                    <Plus size={15} weight="bold" />
                    <span>Tạo API Key mới</span>
                  </Button>
                </div>

                {access.activeKeyCount >= access.maxActiveKeys && (
                  <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                    Bạn đã đạt giới hạn tối đa {access.maxActiveKeys} API Key đang hoạt động. Hãy thu
                    hồi key cũ hoặc xoay key nếu cần tạo mới.
                  </p>
                )}

                {keyActionError && (
                  <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
                    {keyActionError}
                  </p>
                )}

                {keys.length === 0 ? (
                  <AdminEmpty
                    title="Chưa có API Key nào"
                    description="Nhấn “Tạo API Key mới” để bắt đầu kết nối hệ thống của bạn với Partner API V1."
                  />
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0B1020]">
                    <table className="min-w-full divide-y divide-white/10 text-left text-xs">
                      <thead className="bg-[#0C101C] font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                        <tr>
                          <th className="px-4 py-3">Key</th>
                          <th className="px-4 py-3">Prefix</th>
                          <th className="px-4 py-3">Quyền hiệu lực</th>
                          <th className="px-4 py-3">Trạng thái</th>
                          <th className="px-4 py-3">Lần dùng cuối</th>
                          <th className="px-4 py-3">Hết hạn</th>
                          <th className="px-4 py-3 text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-[#DCE4F8]">
                        {keys.map((item) => (
                          <tr key={item.id} className="hover:bg-white/[0.02]">
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#F8FAFC]">{item.name}</div>
                              <div className="mt-0.5 text-[11px] text-[#7C8EB5]">
                                <ShortId value={item.id} />
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-[#93C5FD]">
                              {item.keyPrefix}...
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex max-w-xs flex-wrap gap-1">
                                {item.effectiveScopes.map((scope) => (
                                  <span
                                    key={scope}
                                    className="rounded border border-white/10 bg-[#07080D] px-1.5 py-0.5 font-mono text-[10px] text-[#CBD5E1]"
                                  >
                                    {scope}
                                  </span>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge
                                label={KEY_STATUS_LABELS[item.status]}
                                tone={keyStatusTone(item.status)}
                              />
                            </td>
                            <td className="px-4 py-3 text-[#94A3B8]">
                              {item.lastUsedAt ? formatDateTime(item.lastUsedAt) : 'Chưa sử dụng'}
                            </td>
                            <td className="px-4 py-3 text-[#94A3B8]">
                              {item.expiresAt ? formatDateTime(item.expiresAt) : 'Không hết hạn'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  disabled={!item.isActive || keyActionLoading}
                                  onClick={() => setRotateTarget(item)}
                                >
                                  <Key size={13} weight="bold" />
                                  <span>Xoay key</span>
                                </Button>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  className="border-rose-400/40 text-rose-200 hover:bg-rose-500/15"
                                  disabled={!item.isActive || keyActionLoading}
                                  onClick={() => setRevokeTarget(item)}
                                >
                                  Thu hồi
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {/* Tab 2: IP Whitelist */}
            {activeTab === 'whitelist' && (
              <section className="rounded-2xl border border-white/10 bg-[#0B1020] p-5 space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#F8FAFC]">
                    Danh sách IP Whitelist
                  </h2>
                  <p className="mt-1 text-xs text-[#8F9BB8]">
                    Nhập mỗi dòng 1 địa chỉ IPv4, IPv6 hoặc dải CIDR (tối đa 50 dòng). Để trống hoàn
                    toàn nếu cho phép gọi API từ mọi địa chỉ IP.
                  </p>
                </div>

                <AdminTextAreaField
                  label="Địa chỉ IP / CIDR được phép (1 dòng / mục)"
                  value={whitelistText}
                  onChange={(e) => setWhitelistText(e.target.value)}
                  placeholder={'203.0.113.10\n198.51.100.0/24'}
                  rows={6}
                />

                {whitelistError && (
                  <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200">
                    {whitelistError}
                  </p>
                )}
                {whitelistMessage && (
                  <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-200">
                    {whitelistMessage}
                  </p>
                )}

                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={whitelistSaving}
                    onClick={() => void handleSaveWhitelist()}
                  >
                    {whitelistSaving ? 'Đang lưu...' : 'Lưu IP Whitelist'}
                  </Button>
                </div>
              </section>
            )}

            {/* Tab 3: Partner Orders & Request Logs */}
            {activeTab === 'activity' && (
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectActivitySubTab('orders')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        activityTab === 'orders'
                          ? 'bg-[#0EA5FF]/20 text-sky-200 border border-[#0EA5FF]/40'
                          : 'bg-[#0B1020] text-[#8F9BB8] border border-white/10'
                      }`}
                    >
                      Đơn hàng qua API
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectActivitySubTab('logs')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                        activityTab === 'logs'
                          ? 'bg-[#0EA5FF]/20 text-sky-200 border border-[#0EA5FF]/40'
                          : 'bg-[#0B1020] text-[#8F9BB8] border border-white/10'
                      }`}
                    >
                      Nhật ký Request
                    </button>
                  </div>
                </div>

                {activityTab === 'orders' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-[#0B1020] p-4">
                      <AdminSelectField
                        label="Trạng thái đơn"
                        value={orderStatusFilter}
                        onChange={(e) => {
                          const next = e.target.value as 'ALL' | OrderStatus;
                          setOrderStatusFilter(next);
                          setOrdersPage(1);
                          void loadOrders(1, next, orderRefFilter);
                        }}
                        options={[
                          { label: 'Tất cả', value: 'ALL' },
                          { label: 'Chờ thanh toán', value: 'PENDING' },
                          { label: 'Đang xử lý', value: 'PROCESSING' },
                          { label: 'Hoàn tất', value: 'COMPLETED' },
                          { label: 'Đã hủy', value: 'CANCELLED' },
                          { label: 'Hoàn tiền một phần', value: 'PARTIALLY_REFUNDED' },
                          { label: 'Đã hoàn tiền', value: 'REFUNDED' },
                        ]}
                        className="w-48"
                      />
                      <AdminField
                        label="Mã đối soát (partnerReference)"
                        value={orderRefFilter}
                        onChange={(e) => setOrderRefFilter(e.target.value)}
                        placeholder="VD: REF-001"
                        className="w-56"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={ordersLoading}
                        onClick={() => {
                          setOrdersPage(1);
                          void loadOrders(1, orderStatusFilter, orderRefFilter);
                        }}
                      >
                        Lọc đơn hàng
                      </Button>
                    </div>

                    {ordersLoading ? (
                      <AdminLoading />
                    ) : ordersError ? (
                      <AdminError
                        message={ordersError}
                        onRetry={() => void loadOrders(ordersPage, orderStatusFilter, orderRefFilter)}
                      />
                    ) : orders.length === 0 ? (
                      <AdminEmpty
                        title="Chưa có đơn hàng Partner API"
                        description="Các đơn tạo qua endpoint POST /api/v1/partner/orders sẽ xuất hiện tại đây."
                      />
                    ) : (
                      <>
                        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0B1020]">
                          <table className="min-w-full divide-y divide-white/10 text-left text-xs">
                            <thead className="bg-[#0C101C] font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                              <tr>
                                <th className="px-4 py-3">Đơn hàng</th>
                                <th className="px-4 py-3">Mã đối soát</th>
                                <th className="px-4 py-3">Trạng thái</th>
                                <th className="px-4 py-3">Thanh toán</th>
                                <th className="px-4 py-3">Tổng tiền</th>
                                <th className="px-4 py-3">Thời gian</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-[#DCE4F8]">
                              {orders.map((order) => (
                                <tr key={order.id} className="hover:bg-white/[0.02]">
                                  <td className="px-4 py-3">
                                    <div className="font-mono font-bold text-[#F8FAFC]">
                                      {order.orderNumber}
                                    </div>
                                    <div className="mt-0.5 text-[11px] text-[#7C8EB5]">
                                      <ShortId value={order.id} />
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 font-mono text-[#93C5FD]">
                                    {order.partnerReference || '—'}
                                  </td>
                                  <td className="px-4 py-3">
                                    <StatusBadge
                                      label={labelOf(ORDER_STATUS_LABELS, order.status)}
                                      tone={orderStatusTone(order.status)}
                                    />
                                  </td>
                                  <td className="px-4 py-3">
                                    <StatusBadge
                                      label={labelOf(
                                        ORDER_PAYMENT_STATUS_LABELS,
                                        order.paymentStatus
                                      )}
                                      tone={orderStatusTone(order.paymentStatus)}
                                    />
                                  </td>
                                  <td className="px-4 py-3 font-mono font-bold text-[#F8FAFC]">
                                    {formatCurrency(order.totalAmount, order.currency)}
                                  </td>
                                  <td className="px-4 py-3 text-[#94A3B8]">
                                    {formatDateTime(order.placedAt)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <Pagination
                          page={ordersPage}
                          totalPages={ordersTotalPages}
                          onChange={(nextPage) => {
                            setOrdersPage(nextPage);
                            void loadOrders(nextPage, orderStatusFilter, orderRefFilter);
                          }}
                        />
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-white/10 bg-[#0B1020] p-4">
                      <AdminSelectField
                        label="HTTP Status Code"
                        value={logStatusCodeFilter}
                        onChange={(e) => {
                          const next = e.target.value;
                          setLogStatusCodeFilter(next);
                          setLogsPage(1);
                          void loadLogs(1, next);
                        }}
                        options={[
                          { label: 'Tất cả', value: 'ALL' },
                          { label: '200 OK', value: '200' },
                          { label: '201 Created', value: '201' },
                          { label: '400 Bad Request', value: '400' },
                          { label: '401 Unauthorized', value: '401' },
                          { label: '403 Forbidden', value: '403' },
                          { label: '404 Not Found', value: '404' },
                          { label: '429 Rate Limited', value: '429' },
                          { label: '500 Server Error', value: '500' },
                        ]}
                        className="w-48"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={logsLoading}
                        onClick={() => void loadLogs(logsPage, logStatusCodeFilter)}
                      >
                        Tải lại nhật ký
                      </Button>
                    </div>

                    {logsLoading ? (
                      <AdminLoading />
                    ) : logsError ? (
                      <AdminError
                        message={logsError}
                        onRetry={() => void loadLogs(logsPage, logStatusCodeFilter)}
                      />
                    ) : logs.length === 0 ? (
                      <AdminEmpty
                        title="Chưa có nhật ký request"
                        description="Lịch sử gọi Partner API V1 từ các API Key của bạn sẽ được ghi nhận tại đây."
                      />
                    ) : (
                      <>
                        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0B1020]">
                          <table className="min-w-full divide-y divide-white/10 text-left text-xs">
                            <thead className="bg-[#0C101C] font-mono text-[10px] uppercase tracking-wider text-[#64748B]">
                              <tr>
                                <th className="px-4 py-3">Endpoint</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Key</th>
                                <th className="px-4 py-3">Độ trễ</th>
                                <th className="px-4 py-3">IP</th>
                                <th className="px-4 py-3">Lỗi</th>
                                <th className="px-4 py-3">Thời gian</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-[#DCE4F8]">
                              {logs.map((log) => (
                                <tr key={log.id} className="hover:bg-white/[0.02]">
                                  <td className="px-4 py-3 font-mono">
                                    <span className="mr-1.5 font-bold text-sky-300">
                                      {log.method}
                                    </span>
                                    <span>{log.path}</span>
                                  </td>
                                  <td className="px-4 py-3">
                                    <StatusBadge
                                      label={String(log.statusCode)}
                                      tone={logStatusTone(log.statusCode)}
                                    />
                                  </td>
                                  <td className="px-4 py-3 font-mono text-[#94A3B8]">
                                    {log.keyPrefix ? `${log.keyPrefix}...` : '—'}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-[#94A3B8]">
                                    {log.durationMs} ms
                                  </td>
                                  <td className="px-4 py-3 font-mono text-[#94A3B8]">
                                    {log.ipAddress || '—'}
                                  </td>
                                  <td className="px-4 py-3 font-mono text-rose-300">
                                    {log.errorCode || '—'}
                                  </td>
                                  <td className="px-4 py-3 text-[#94A3B8]">
                                    {formatDateTime(log.createdAt)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <Pagination
                          page={logsPage}
                          totalPages={logsTotalPages}
                          onChange={(nextPage) => {
                            setLogsPage(nextPage);
                            void loadLogs(nextPage, logStatusCodeFilter);
                          }}
                        />
                      </>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Tab 4: OpenAPI Docs */}
            {activeTab === 'docs' && (
              <section className="space-y-4">
                {docsLoading ? (
                  <AdminLoading />
                ) : docsError ? (
                  <AdminError message={docsError} onRetry={() => void loadDocs()} />
                ) : !docsSpec ? (
                  <AdminEmpty
                    title="Chưa có tài liệu OpenAPI"
                    description="Không tải được đặc tả OpenAPI cho Partner API V1."
                  />
                ) : (
                  <>
                    <div className="rounded-2xl border border-white/10 bg-[#0B1020] p-5 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="text-base font-extrabold text-[#F8FAFC]">
                            {docsSpec.info.title} (v{docsSpec.info.version})
                          </h2>
                          {docsSpec.info.description && (
                            <p className="mt-1 text-xs text-[#8F9BB8]">
                              {docsSpec.info.description}
                            </p>
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={handleDownloadOpenApiJson}
                        >
                          <DownloadSimple size={15} weight="bold" />
                          <span>Tải OpenAPI JSON</span>
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <CopyableField label="Base Path" value={serverBase} />
                        <CopyableField label="Header xác thực" value="X-API-Key: <API_KEY>" />
                      </div>

                      <div className="space-y-2.5">
                        <CopyableField
                          label="Ví dụ cURL lấy danh sách sản phẩm"
                          value={curlProducts}
                        />
                        <CopyableField
                          label="Ví dụ cURL tạo đơn hàng B2B"
                          value={curlCreateOrder}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-[#0B1020] p-5 space-y-3">
                      <h3 className="text-sm font-extrabold text-[#F8FAFC]">
                        Danh sách Endpoint ({Object.keys(docsSpec.paths ?? {}).length} đường dẫn)
                      </h3>
                      <div className="space-y-2">
                        {Object.entries(docsSpec.paths ?? {}).flatMap(([path, methods]) =>
                          Object.entries(methods).map(([method, op]) => (
                            <div
                              key={`${method}-${path}`}
                              className="rounded-xl border border-white/10 bg-[#07080D] p-3.5"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-[#0EA5FF]/15 px-2 py-0.5 font-mono text-[11px] font-black uppercase text-sky-300">
                                  {method.toUpperCase()}
                                </span>
                                <code className="font-mono text-xs font-bold text-[#F8FAFC]">
                                  {serverBase}
                                  {path}
                                </code>
                              </div>
                              {op.summary && (
                                <p className="mt-1.5 text-xs font-semibold text-[#DCE4F8]">
                                  {op.summary}
                                </p>
                              )}
                              {op.description && (
                                <p className="mt-0.5 text-xs text-[#8F9BB8]">{op.description}</p>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        )}
      </div>

      {/* Create Key Modal */}
      <AdminModal
        open={createOpen}
        title="Tạo Partner API Key mới"
        description="Chọn phạm vi quyền tối thiểu cần thiết cho hệ thống tích hợp."
        onClose={() => {
          if (!createSubmitting) setCreateOpen(false);
        }}
      >
        <div className="space-y-4">
          <AdminField
            label="Tên gợi nhớ API Key"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            placeholder="VD: Server đặt hàng chính"
          />

          <div>
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
              Phạm vi quyền (Scopes)
            </span>
            <div className="mt-2 space-y-2">
              {(access?.allowedScopes ?? []).map((scope) => (
                <label
                  key={scope}
                  className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#07080D] px-3 py-2 text-xs text-[#DCE4F8] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={keyScopes.includes(scope)}
                    onChange={() => toggleCreateScope(scope)}
                    className="h-4 w-4 accent-[#0EA5FF]"
                  />
                  <span>{PARTNER_SCOPE_LABELS[scope]}</span>
                </label>
              ))}
            </div>
          </div>

          <AdminField
            label="Thời hạn hết hạn (tùy chọn)"
            type="datetime-local"
            value={keyExpiresAt}
            onChange={(e) => setKeyExpiresAt(e.target.value)}
          />

          {createError && (
            <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {createError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={createSubmitting}
              onClick={() => setCreateOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={createSubmitting}
              onClick={() => void handleCreateKey()}
            >
              {createSubmitting ? 'Đang tạo...' : 'Tạo API Key'}
            </Button>
          </div>
        </div>
      </AdminModal>

      {/* One-time Plaintext Key Reveal Modal */}
      <AdminModal
        open={Boolean(revealedKey)}
        title={revealedKey?.title ?? 'API Key mới'}
        description="Lưu lại khóa bí mật này ngay bây giờ."
        onClose={() => setRevealedKey(null)}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
            Chuỗi API Key đầy đủ chỉ hiển thị <strong>một lần duy nhất</strong> vì lý do bảo mật.
            Sau khi đóng hộp thoại này, bạn sẽ không thể xem lại khóa bí mật.
          </div>

          {revealedKey && (
            <CopyableField
              label={`API Key (${revealedKey.keyPrefix}...)`}
              value={revealedKey.apiKey}
              highlight
            />
          )}

          <div className="flex justify-end">
            <Button type="button" variant="primary" size="sm" onClick={() => setRevealedKey(null)}>
              Tôi đã lưu khóa an toàn
            </Button>
          </div>
        </div>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(rotateTarget)}
        title="Xoay (Rotate) API Key"
        description={
          rotateTarget
            ? `Khóa cũ "${rotateTarget.name}" (${rotateTarget.keyPrefix}...) sẽ bị thu hồi ngay lập tức và thay bằng khóa mới cùng cấu hình quyền. Tiếp tục?`
            : ''
        }
        confirmLabel="Xoay key"
        loading={keyActionLoading}
        onCancel={() => {
          if (!keyActionLoading) setRotateTarget(null);
        }}
        onConfirm={() => void handleRotateKey()}
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="Thu hồi API Key"
        description={
          revokeTarget
            ? `Thu hồi vĩnh viễn API Key "${revokeTarget.name}" (${revokeTarget.keyPrefix}...)? Mọi request đang dùng khóa này sẽ bị từ chối ngay.`
            : ''
        }
        confirmLabel="Thu hồi key"
        danger
        loading={keyActionLoading}
        onCancel={() => {
          if (!keyActionLoading) setRevokeTarget(null);
        }}
        onConfirm={() => void handleRevokeKey()}
      />
    </PageContainer>
  );
}
