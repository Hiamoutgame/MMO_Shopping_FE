import { useEffect, useState } from 'react';
import { adminIdentityApi, adminPartnerApi } from '../../common/apis/adminApi';
import {
  fromDateTimeLocal,
  getAdminErrorMessage,
  parseLines,
} from '../../common/libs/adminForm';
import { booleanTone } from '../../common/libs/adminStatus';
import { formatCurrency, formatDateTime } from '../../common/libs/formatter';
import type { AdminAccountDto } from '../../common/models/admin';
import {
  PARTNER_SCOPE_LABELS,
  PARTNER_SCOPES,
  type AdminPartnerAccessDto,
  type AdminPartnerKeyDto,
  type AdminPartnerReportDto,
  type PartnerKeyStatus,
  type PartnerRequestLogDto,
  type PartnerScope,
} from '../../common/models/partner';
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
import { Pagination } from '../../components/Pagination/Pagination';
import { ShortId } from '../../components/ShortId/ShortId';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

type PartnerTab = 'partners' | 'keys' | 'logs' | 'report';

const TAB_LABELS: Record<PartnerTab, string> = {
  partners: 'Đối tác & Quyền',
  keys: 'API Keys',
  logs: 'Nhật ký Request',
  report: 'Báo cáo doanh thu',
};

const PAGE_SIZE = 20;

interface AccessFormState {
  accountId: string;
  enabled: boolean;
  allowedScopes: PartnerScope[];
  rateLimitPerMinute: string;
  maxActiveKeys: string;
  ipWhitelistText: string;
  note: string;
}

const emptyAccessForm: AccessFormState = {
  accountId: '',
  enabled: true,
  allowedScopes: ['products:read', 'inventory:read', 'orders:read'],
  rateLimitPerMinute: '60',
  maxActiveKeys: '3',
  ipWhitelistText: '',
  note: '',
};

function keyStatusTone(status: PartnerKeyStatus): StatusTone {
  switch (status) {
    case 'ACTIVE':
      return 'green';
    case 'REVOKED':
      return 'red';
    case 'EXPIRED':
    default:
      return 'amber';
  }
}

function keyStatusLabel(status: PartnerKeyStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'Hoạt động';
    case 'REVOKED':
      return 'Đã thu hồi';
    case 'EXPIRED':
    default:
      return 'Hết hạn';
  }
}

function httpStatusTone(code: number): StatusTone {
  if (code >= 200 && code < 300) return 'green';
  if (code >= 400 && code < 500) return 'amber';
  return 'red';
}

export default function AdminIntegrationsPage() {
  const [tab, setTab] = useState<PartnerTab>('partners');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  // Tab 1: Partners
  const [partners, setPartners] = useState<AdminPartnerAccessDto[]>([]);
  const [partnerSearch, setPartnerSearch] = useState('');
  const [appliedPartnerSearch, setAppliedPartnerSearch] = useState('');
  const [enabledFilter, setEnabledFilter] = useState<'' | 'true' | 'false'>('');

  // Tab 2: Keys
  const [keys, setKeys] = useState<AdminPartnerKeyDto[]>([]);
  const [keyAccountFilter, setKeyAccountFilter] = useState('');
  const [appliedKeyAccount, setAppliedKeyAccount] = useState('');
  const [keyActiveFilter, setKeyActiveFilter] = useState<'' | 'true' | 'false'>('');

  // Tab 3: Logs
  const [logs, setLogs] = useState<PartnerRequestLogDto[]>([]);
  const [logAccountFilter, setLogAccountFilter] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState('');
  const [logFrom, setLogFrom] = useState('');
  const [logTo, setLogTo] = useState('');
  const [appliedLogFilters, setAppliedLogFilters] = useState<{
    accountId?: string;
    statusCode?: number;
    from?: string;
    to?: string;
  }>({});

  // Tab 4: Report
  const [report, setReport] = useState<AdminPartnerReportDto | null>(null);
  const [reportAccountFilter, setReportAccountFilter] = useState('');
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');
  const [appliedReportFilters, setAppliedReportFilters] = useState<{
    accountId?: string;
    from?: string;
    to?: string;
  }>({});

  // Access modal (grant / edit / detail)
  const [accessModalMode, setAccessModalMode] = useState<'create' | 'edit' | 'detail' | null>(null);
  const [selectedAccess, setSelectedAccess] = useState<AdminPartnerAccessDto | null>(null);
  const [accessForm, setAccessForm] = useState<AccessFormState>(emptyAccessForm);
  const [userSearch, setUserSearch] = useState('');
  const [userCandidates, setUserCandidates] = useState<AdminAccountDto[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [accessFormError, setAccessFormError] = useState<string | null>(null);
  const [accessSaving, setAccessSaving] = useState(false);

  // Disable access confirm
  const [disablingPartner, setDisablingPartner] = useState<AdminPartnerAccessDto | null>(null);
  const [disablingBusy, setDisablingBusy] = useState(false);

  // Key detail + revoke
  const [selectedKey, setSelectedKey] = useState<AdminPartnerKeyDto | null>(null);
  const [revokingKey, setRevokingKey] = useState<AdminPartnerKeyDto | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [revokeConfirmOpen, setRevokeConfirmOpen] = useState(false);
  const [revokeBusy, setRevokeBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (tab === 'partners') {
      adminPartnerApi
        .partners({
          page,
          pageSize: PAGE_SIZE,
          enabled: enabledFilter === '' ? undefined : enabledFilter === 'true',
          search: appliedPartnerSearch || undefined,
        })
        .then((res) => {
          if (cancelled) return;
          setPartners(res.items);
          setTotalPages(res.totalPages);
          setError(null);
        })
        .catch((err) => {
          if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải danh sách đối tác.'));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else if (tab === 'keys') {
      adminPartnerApi
        .keys({
          page,
          pageSize: PAGE_SIZE,
          accountId: appliedKeyAccount || undefined,
          isActive: keyActiveFilter === '' ? undefined : keyActiveFilter === 'true',
        })
        .then((res) => {
          if (cancelled) return;
          setKeys(res.items);
          setTotalPages(res.totalPages);
          setError(null);
        })
        .catch((err) => {
          if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải danh sách API keys.'));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else if (tab === 'logs') {
      adminPartnerApi
        .logs({
          page,
          pageSize: PAGE_SIZE,
          ...appliedLogFilters,
        })
        .then((res) => {
          if (cancelled) return;
          setLogs(res.items);
          setTotalPages(res.totalPages);
          setError(null);
        })
        .catch((err) => {
          if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải nhật ký request.'));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    } else {
      adminPartnerApi
        .report(appliedReportFilters)
        .then((res) => {
          if (cancelled) return;
          setReport(res);
          setTotalPages(0);
          setError(null);
        })
        .catch((err) => {
          if (!cancelled) setError(getAdminErrorMessage(err, 'Không thể tải báo cáo doanh thu đối tác.'));
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [
    appliedKeyAccount,
    appliedLogFilters,
    appliedPartnerSearch,
    appliedReportFilters,
    enabledFilter,
    keyActiveFilter,
    page,
    reloadKey,
    setError,
    setLoading,
    tab,
  ]);

  const switchTab = (next: PartnerTab) => {
    if (next === tab) return;
    beginRequest();
    setPage(1);
    setTab(next);
  };

  const loadUserCandidates = async (searchText: string) => {
    setUsersLoading(true);
    try {
      const res = await adminIdentityApi.accounts({
        search: searchText.trim() || undefined,
        role: 'USER',
        page: 1,
        pageSize: 50,
      });
      const onlyUsers = res.items.filter((a) => !a.role || a.role.code === 'USER');
      setUserCandidates(onlyUsers);
      setAccessForm((cur) => ({
        ...cur,
        accountId: cur.accountId || onlyUsers[0]?.id || '',
      }));
    } catch {
      setUserCandidates([]);
    } finally {
      setUsersLoading(false);
    }
  };

  const openGrantModal = () => {
    setSelectedAccess(null);
    setAccessForm(emptyAccessForm);
    setAccessFormError(null);
    setUserSearch('');
    setAccessModalMode('create');
    void loadUserCandidates('');
  };

  const openEditAccess = (access: AdminPartnerAccessDto, mode: 'edit' | 'detail') => {
    setSelectedAccess(access);
    setAccessFormError(null);
    setAccessForm({
      accountId: access.accountId,
      enabled: access.enabled,
      allowedScopes: [...access.allowedScopes],
      rateLimitPerMinute: String(access.rateLimitPerMinute),
      maxActiveKeys: String(access.maxActiveKeys),
      ipWhitelistText: access.ipWhitelist.join('\n'),
      note: access.note ?? '',
    });
    setAccessModalMode(mode);
  };

  const toggleScope = (scope: PartnerScope) => {
    setAccessForm((cur) => {
      const exists = cur.allowedScopes.includes(scope);
      return {
        ...cur,
        allowedScopes: exists
          ? cur.allowedScopes.filter((s) => s !== scope)
          : [...cur.allowedScopes, scope],
      };
    });
  };

  const saveAccess = async () => {
    setAccessFormError(null);
    if (!accessForm.accountId.trim()) {
      setAccessFormError('Vui lòng chọn tài khoản khách hàng (USER).');
      return;
    }
    const rate = Number(accessForm.rateLimitPerMinute);
    const maxKeys = Number(accessForm.maxActiveKeys);
    if (!Number.isInteger(rate) || rate < 1 || rate > 6000) {
      setAccessFormError('Giới hạn request/phút phải là số nguyên từ 1 đến 6000.');
      return;
    }
    if (!Number.isInteger(maxKeys) || maxKeys < 1 || maxKeys > 20) {
      setAccessFormError('Số API key tối đa phải là số nguyên từ 1 đến 20.');
      return;
    }

    const ipWhitelist = parseLines(accessForm.ipWhitelistText) ?? [];
    if (ipWhitelist.length > 50) {
      setAccessFormError('Danh sách IP whitelist tối đa 50 mục.');
      return;
    }

    setAccessSaving(true);
    try {
      await adminPartnerApi.updateAccess(accessForm.accountId.trim(), {
        enabled: accessForm.enabled,
        allowedScopes: accessForm.allowedScopes,
        ipWhitelist,
        rateLimitPerMinute: rate,
        maxActiveKeys: maxKeys,
        note: accessForm.note.trim() ? accessForm.note.trim() : null,
      });
      setAccessModalMode(null);
      setActionNotice('Đã cập nhật quyền Partner API.');
      reload();
    } catch (err) {
      setAccessFormError(getAdminErrorMessage(err, 'Không thể lưu quyền Partner API.'));
    } finally {
      setAccessSaving(false);
    }
  };

  const confirmDisablePartner = async () => {
    if (!disablingPartner) return;
    setDisablingBusy(true);
    try {
      await adminPartnerApi.updateAccess(disablingPartner.accountId, { enabled: false });
      setDisablingPartner(null);
      setActionNotice(`Đã tắt quyền Partner API của ${disablingPartner.account?.email ?? disablingPartner.accountId}.`);
      reload();
    } catch (err) {
      setDisablingPartner(null);
      setError(getAdminErrorMessage(err, 'Không thể tắt quyền đối tác.'));
    } finally {
      setDisablingBusy(false);
    }
  };

  const confirmRevokeKey = async () => {
    if (!revokingKey) return;
    setRevokeBusy(true);
    try {
      await adminPartnerApi.revokeKey(
        revokingKey.id,
        revokeReason.trim() ? { reason: revokeReason.trim() } : {},
      );
      setRevokeConfirmOpen(false);
      setRevokingKey(null);
      setRevokeReason('');
      setActionNotice(`Đã thu hồi API key ${revokingKey.keyPrefix}.`);
      reload();
    } catch (err) {
      setRevokeConfirmOpen(false);
      setRevokingKey(null);
      setError(getAdminErrorMessage(err, 'Không thể thu hồi API key.'));
    } finally {
      setRevokeBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-extrabold text-white">Partner API V1</h1>
          <p className="mt-1 text-[13px] text-[#94A3B8]">
            Cấp quyền đối tác B2B, giám sát API Key, nhật ký request và báo cáo doanh thu Partner API.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {tab === 'partners' && (
            <Button size="sm" onClick={openGrantModal}>
              + Cấp quyền đối tác
            </Button>
          )}
          <div className="flex flex-wrap gap-1 rounded-[10px] border border-white/10 bg-[#0B1020] p-1">
            {(Object.keys(TAB_LABELS) as PartnerTab[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => switchTab(key)}
                className={
                  tab === key
                    ? 'cursor-pointer rounded-[8px] bg-[#162033CC] px-3 py-1.5 text-[12px] font-bold text-white'
                    : 'cursor-pointer rounded-[8px] px-3 py-1.5 text-[12px] font-medium text-[#94A3B8] hover:text-white'
                }
              >
                {TAB_LABELS[key]}
              </button>
            ))}
          </div>
        </div>
      </header>

      {actionNotice && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-200">
          <span>{actionNotice}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            className="cursor-pointer text-xs font-bold underline"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Bộ lọc theo từng tab */}
      {tab === 'partners' && (
        <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-3">
          <AdminField
            label="Tìm email / tên đối tác"
            value={partnerSearch}
            placeholder="email hoặc tên tài khoản"
            onChange={(e) => setPartnerSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                beginRequest();
                setPage(1);
                setAppliedPartnerSearch(partnerSearch.trim());
                reload();
              }
            }}
          />
          <AdminSelectField
            label="Trạng thái quyền"
            value={enabledFilter}
            onChange={(e) => {
              beginRequest();
              setPage(1);
              setEnabledFilter(e.target.value as '' | 'true' | 'false');
            }}
            options={[
              { label: 'Tất cả', value: '' },
              { label: 'Đang bật', value: 'true' },
              { label: 'Đã tắt', value: 'false' },
            ]}
          />
          <div className="flex items-end">
            <Button
              variant="secondary"
              size="sm"
              className="h-9 w-full"
              onClick={() => {
                beginRequest();
                setPage(1);
                setAppliedPartnerSearch(partnerSearch.trim());
                reload();
              }}
            >
              Áp dụng
            </Button>
          </div>
        </section>
      )}

      {tab === 'keys' && (
        <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-3">
          <AdminField
            label="ID tài khoản (UUID)"
            value={keyAccountFilter}
            placeholder="Lọc theo UUID tài khoản"
            onChange={(e) => setKeyAccountFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                beginRequest();
                setPage(1);
                setAppliedKeyAccount(keyAccountFilter.trim());
                reload();
              }
            }}
          />
          <AdminSelectField
            label="Trạng thái Key"
            value={keyActiveFilter}
            onChange={(e) => {
              beginRequest();
              setPage(1);
              setKeyActiveFilter(e.target.value as '' | 'true' | 'false');
            }}
            options={[
              { label: 'Tất cả', value: '' },
              { label: 'Đang kích hoạt', value: 'true' },
              { label: 'Đã thu hồi', value: 'false' },
            ]}
          />
          <div className="flex items-end">
            <Button
              variant="secondary"
              size="sm"
              className="h-9 w-full"
              onClick={() => {
                beginRequest();
                setPage(1);
                setAppliedKeyAccount(keyAccountFilter.trim());
                reload();
              }}
            >
              Áp dụng
            </Button>
          </div>
        </section>
      )}

      {tab === 'logs' && (
        <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-5">
          <AdminField
            label="ID tài khoản (UUID)"
            value={logAccountFilter}
            placeholder="UUID tài khoản"
            onChange={(e) => setLogAccountFilter(e.target.value)}
          />
          <AdminField
            label="Mã HTTP"
            type="number"
            min={100}
            max={599}
            value={logStatusFilter}
            placeholder="VD: 200, 403, 429"
            onChange={(e) => setLogStatusFilter(e.target.value)}
          />
          <AdminField
            label="Từ ngày"
            type="datetime-local"
            value={logFrom}
            onChange={(e) => setLogFrom(e.target.value)}
          />
          <AdminField
            label="Đến ngày"
            type="datetime-local"
            value={logTo}
            onChange={(e) => setLogTo(e.target.value)}
          />
          <div className="flex items-end">
            <Button
              variant="secondary"
              size="sm"
              className="h-9 w-full"
              onClick={() => {
                beginRequest();
                setPage(1);
                const parsedCode = logStatusFilter.trim() ? Number(logStatusFilter.trim()) : undefined;
                setAppliedLogFilters({
                  accountId: logAccountFilter.trim() || undefined,
                  statusCode:
                    parsedCode && Number.isInteger(parsedCode) ? parsedCode : undefined,
                  from: fromDateTimeLocal(logFrom),
                  to: fromDateTimeLocal(logTo),
                });
                reload();
              }}
            >
              Áp dụng
            </Button>
          </div>
        </section>
      )}

      {tab === 'report' && (
        <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-4">
          <AdminField
            label="ID tài khoản (UUID)"
            value={reportAccountFilter}
            placeholder="Để trống = toàn bộ đối tác"
            onChange={(e) => setReportAccountFilter(e.target.value)}
          />
          <AdminField
            label="Từ ngày"
            type="datetime-local"
            value={reportFrom}
            onChange={(e) => setReportFrom(e.target.value)}
          />
          <AdminField
            label="Đến ngày"
            type="datetime-local"
            value={reportTo}
            onChange={(e) => setReportTo(e.target.value)}
          />
          <div className="flex items-end">
            <Button
              variant="secondary"
              size="sm"
              className="h-9 w-full"
              onClick={() => {
                beginRequest();
                setAppliedReportFilters({
                  accountId: reportAccountFilter.trim() || undefined,
                  from: fromDateTimeLocal(reportFrom),
                  to: fromDateTimeLocal(reportTo),
                });
                reload();
              }}
            >
              Xem báo cáo
            </Button>
          </div>
        </section>
      )}

      {/* Nội dung từng tab: loading -> error -> empty -> data */}
      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : tab === 'partners' ? (
        partners.length === 0 ? (
          <AdminEmpty
            title="Chưa có đối tác Partner API nào"
            description="Bấm + Cấp quyền đối tác để kích hoạt quyền gọi Partner API V1 cho tài khoản USER."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[960px] text-left text-[13px]">
              <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Tài khoản</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Phạm vi (Scopes)</th>
                  <th className="px-4 py-3 font-semibold">Rate / Key</th>
                  <th className="px-4 py-3 font-semibold">IP Whitelist</th>
                  <th className="px-4 py-3 font-semibold">Cập nhật</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {partners.map((partner) => (
                  <tr key={partner.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#DCE4F8]">
                        {partner.account?.email ?? '-'}
                      </div>
                      <div className="text-[11px] text-[#7F8BA5]">
                        {partner.account?.name || '-'} · <ShortId value={partner.accountId} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={booleanTone(partner.enabled)}
                        label={partner.enabled ? 'Đang bật' : 'Đã tắt'}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {partner.allowedScopes.length === 0 ? (
                          <span className="text-xs text-[#566079]">Không có</span>
                        ) : (
                          partner.allowedScopes.map((scope) => (
                            <span
                              key={scope}
                              className="rounded border border-sky-400/25 bg-sky-500/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-300"
                            >
                              {scope}
                            </span>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[#DCE4F8]">
                      <div>{partner.rateLimitPerMinute}/phút</div>
                      <div className="text-[11px] text-[#94A3B8]">
                        Key: {partner.activeKeyCount ?? 0}/{partner.maxActiveKeys}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#94A3B8]">
                      {partner.ipWhitelist.length > 0
                        ? `${partner.ipWhitelist.length} IP/CIDR`
                        : 'Không giới hạn'}
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">
                      {formatDateTime(partner.updatedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => openEditAccess(partner, 'detail')}
                          className="cursor-pointer text-[12px] font-bold text-[#0EA5FF] hover:underline"
                        >
                          Xem
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditAccess(partner, 'edit')}
                          className="cursor-pointer text-[12px] font-bold text-[#35FFB1] hover:underline"
                        >
                          Sửa quyền
                        </button>
                        {partner.enabled && (
                          <button
                            type="button"
                            onClick={() => setDisablingPartner(partner)}
                            className="cursor-pointer text-[12px] font-bold text-[#FF5C5C] hover:underline"
                          >
                            Tắt quyền
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tab === 'keys' ? (
        keys.length === 0 ? (
          <AdminEmpty title="Chưa có Partner API key nào" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[960px] text-left text-[13px]">
              <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Prefix / ID</th>
                  <th className="px-4 py-3 font-semibold">Tên Key / Tài khoản</th>
                  <th className="px-4 py-3 font-semibold">Scopes</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Dùng gần nhất</th>
                  <th className="px-4 py-3 font-semibold">Hết hạn</th>
                  <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {keys.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <div className="font-mono text-[12px] font-bold text-sky-300">
                        {item.keyPrefix}
                      </div>
                      <div className="text-[11px] text-[#566079]">
                        <ShortId value={item.id} />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#DCE4F8]">{item.name}</div>
                      <div className="text-[11px] text-[#94A3B8]">
                        {item.account?.email ?? <ShortId value={item.accountId} />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {item.scopes.map((s) => (
                          <span
                            key={s}
                            className="rounded border border-white/10 bg-[#07080D] px-1.5 py-0.5 font-mono text-[10px] text-[#DCE4F8]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={keyStatusTone(item.status)}
                        label={keyStatusLabel(item.status)}
                      />
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">
                      {item.lastUsedAt ? formatDateTime(item.lastUsedAt) : '-'}
                    </td>
                    <td className="px-4 py-3 text-[#94A3B8]">
                      {item.expiresAt ? formatDateTime(item.expiresAt) : 'Không giới hạn'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedKey(item)}
                          className="cursor-pointer text-[12px] font-bold text-[#0EA5FF] hover:underline"
                        >
                          Xem
                        </button>
                        {item.isActive && (
                          <button
                            type="button"
                            onClick={() => {
                              setRevokingKey(item);
                              setRevokeReason('');
                              setRevokeConfirmOpen(false);
                            }}
                            className="cursor-pointer text-[12px] font-bold text-[#FF5C5C] hover:underline"
                          >
                            Thu hồi
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : tab === 'logs' ? (
        logs.length === 0 ? (
          <AdminEmpty title="Chưa có nhật ký request Partner API" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[960px] text-left text-[13px]">
              <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Thời gian</th>
                  <th className="px-4 py-3 font-semibold">ID / Tài khoản</th>
                  <th className="px-4 py-3 font-semibold">Key</th>
                  <th className="px-4 py-3 font-semibold">Endpoint</th>
                  <th className="px-4 py-3 font-semibold">HTTP / Lỗi</th>
                  <th className="px-4 py-3 font-semibold">IP</th>
                  <th className="px-4 py-3 text-right font-semibold">Độ trễ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-[#DCE4F8]">
                        {log.account?.email ?? <ShortId value={log.accountId} />}
                      </div>
                      <div className="text-[11px] text-[#566079]">
                        <ShortId value={log.id} />
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#94A3B8]">
                      <div>{log.keyPrefix ?? '-'}</div>
                      {log.apiKeyId && (
                        <div className="text-[10px] text-[#566079]">
                          <ShortId value={log.apiKeyId} />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#DCE4F8]">
                      <span className="font-bold text-sky-300">{log.method}</span> {log.path}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        tone={httpStatusTone(log.statusCode)}
                        label={String(log.statusCode)}
                      />
                      {log.errorCode && (
                        <div className="mt-1 font-mono text-[10px] text-rose-300">
                          {log.errorCode}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#94A3B8]">
                      {log.ipAddress || '-'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#94A3B8]">
                      {log.durationMs}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : !report ? (
        <AdminEmpty title="Chưa có dữ liệu báo cáo" />
      ) : (
        <div className="flex flex-col gap-5">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
              <div className="text-[11px] uppercase text-[#566079]">Tổng đơn Partner API</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-white">
                {report.totalOrders}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
              <div className="text-[11px] uppercase text-[#566079]">Doanh thu gộp</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-sky-300">
                {formatCurrency(report.grossAmount, report.currency)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
              <div className="text-[11px] uppercase text-[#566079]">Hoàn tiền</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-amber-300">
                {formatCurrency(report.refundedAmount, report.currency)}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#0B1020] p-4">
              <div className="text-[11px] uppercase text-[#566079]">Doanh thu thuần</div>
              <div className="mt-1 font-mono text-xl font-extrabold text-emerald-300">
                {formatCurrency(report.netAmount, report.currency)}
              </div>
            </div>
          </section>

          {report.byPartner.length === 0 ? (
            <AdminEmpty title="Chưa phát sinh đơn hàng Partner API trong kỳ" />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full min-w-[780px] text-left text-[13px]">
                <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">ID tài khoản</th>
                    <th className="px-4 py-3 font-semibold">Đối tác</th>
                    <th className="px-4 py-3 text-right font-semibold">Số đơn</th>
                    <th className="px-4 py-3 text-right font-semibold">Doanh thu gộp</th>
                    <th className="px-4 py-3 text-right font-semibold">Hoàn tiền</th>
                    <th className="px-4 py-3 text-right font-semibold">Doanh thu thuần</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {report.byPartner.map((row) => (
                    <tr key={row.accountId} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 text-[11px] text-[#94A3B8]">
                        <ShortId value={row.accountId} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#DCE4F8]">{row.email || '-'}</div>
                        <div className="text-xs text-[#7F8BA5]">{row.name || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[#DCE4F8]">
                        {row.totalOrders}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-sky-300">
                        {formatCurrency(row.grossAmount, report.currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-amber-300">
                        {formatCurrency(row.refundedAmount, report.currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-300">
                        {formatCurrency(row.netAmount, report.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab !== 'report' && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={(next) => {
            if (next === page) return;
            beginRequest();
            setPage(next);
          }}
        />
      )}

      {/* Modal cấp / sửa / xem quyền Partner */}
      <AdminModal
        open={accessModalMode !== null}
        title={
          accessModalMode === 'create'
            ? 'Cấp quyền Partner API cho tài khoản'
            : accessModalMode === 'edit'
              ? `Cập nhật quyền: ${selectedAccess?.account?.email ?? selectedAccess?.accountId}`
              : 'Chi tiết quyền Partner API'
        }
        onClose={() => {
          if (!accessSaving) setAccessModalMode(null);
        }}
        footer={
          accessModalMode === 'detail' ? undefined : (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAccessModalMode(null)}
                disabled={accessSaving}
              >
                Hủy
              </Button>
              <Button size="sm" onClick={() => void saveAccess()} disabled={accessSaving}>
                {accessSaving ? 'Đang lưu...' : 'Lưu quyền'}
              </Button>
            </>
          )
        }
      >
        {accessFormError && (
          <p
            role="alert"
            className="mb-3 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-200"
          >
            {accessFormError}
          </p>
        )}

        {accessModalMode === 'detail' && selectedAccess ? (
          <AdminDetailGrid
            items={[
              { label: 'ID quyền', value: <ShortId value={selectedAccess.id} /> },
              { label: 'ID tài khoản', value: <ShortId value={selectedAccess.accountId} /> },
              { label: 'Email', value: selectedAccess.account?.email },
              { label: 'Trạng thái', value: selectedAccess.enabled ? 'Đang bật' : 'Đã tắt' },
              { label: 'Scopes', value: selectedAccess.allowedScopes.join(', ') || '-' },
              { label: 'Rate limit / phút', value: selectedAccess.rateLimitPerMinute },
              {
                label: 'Key đang bật / Tối đa',
                value: `${selectedAccess.activeKeyCount ?? 0} / ${selectedAccess.maxActiveKeys}`,
              },
              {
                label: 'IP Whitelist',
                value: selectedAccess.ipWhitelist.length
                  ? selectedAccess.ipWhitelist.join(', ')
                  : 'Không giới hạn',
              },
              { label: 'Ghi chú', value: selectedAccess.note },
              {
                label: 'Cấp lúc',
                value: selectedAccess.grantedAt ? formatDateTime(selectedAccess.grantedAt) : null,
              },
              {
                label: 'Thu hồi lúc',
                value: selectedAccess.revokedAt ? formatDateTime(selectedAccess.revokedAt) : null,
              },
              { label: 'Cập nhật lúc', value: formatDateTime(selectedAccess.updatedAt) },
            ]}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {accessModalMode === 'create' && (
              <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#07080D] p-3">
                <div className="flex flex-wrap items-end gap-2">
                  <AdminField
                    className="flex-1"
                    label="Tìm tài khoản khách (USER)"
                    value={userSearch}
                    placeholder="Nhập email hoặc tên để lọc..."
                    onChange={(e) => setUserSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void loadUserCandidates(userSearch);
                    }}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={usersLoading}
                    onClick={() => void loadUserCandidates(userSearch)}
                    className="h-9"
                  >
                    {usersLoading ? 'Đang tìm...' : 'Tìm tài khoản'}
                  </Button>
                </div>
                <AdminSelectField
                  label="Chọn tài khoản (chỉ USER)"
                  value={accessForm.accountId}
                  disabled={accessSaving || usersLoading}
                  onChange={(e) =>
                    setAccessForm((cur) => ({ ...cur, accountId: e.target.value }))
                  }
                  options={
                    userCandidates.length
                      ? userCandidates.map((acc) => ({
                          label: `${acc.email}${acc.name ? ` (${acc.name})` : ''}`,
                          value: acc.id,
                        }))
                      : [{ label: 'Không tìm thấy tài khoản USER phù hợp', value: '' }]
                  }
                />
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-semibold text-[#DCE4F8]">
              <input
                type="checkbox"
                checked={accessForm.enabled}
                disabled={accessSaving}
                onChange={(e) =>
                  setAccessForm((cur) => ({ ...cur, enabled: e.target.checked }))
                }
              />
              Kích hoạt quyền Partner API cho tài khoản này
            </label>

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] font-extrabold uppercase tracking-[1.3px] text-[#566079]">
                Phạm vi được phép (Scopes)
              </span>
              <div className="grid grid-cols-1 gap-2 rounded-xl border border-white/10 bg-[#07080D] p-3 sm:grid-cols-2">
                {PARTNER_SCOPES.map((scope) => (
                  <label
                    key={scope}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-white/5 px-2.5 py-2 text-xs text-[#DCE4F8] hover:bg-white/5"
                  >
                    <input
                      type="checkbox"
                      checked={accessForm.allowedScopes.includes(scope)}
                      disabled={accessSaving}
                      onChange={() => toggleScope(scope)}
                    />
                    <span>{PARTNER_SCOPE_LABELS[scope]}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <AdminField
                label="Giới hạn request / phút (1–6000)"
                type="number"
                min={1}
                max={6000}
                value={accessForm.rateLimitPerMinute}
                disabled={accessSaving}
                onChange={(e) =>
                  setAccessForm((cur) => ({ ...cur, rateLimitPerMinute: e.target.value }))
                }
              />
              <AdminField
                label="Số API Key hoạt động tối đa (1–20)"
                type="number"
                min={1}
                max={20}
                value={accessForm.maxActiveKeys}
                disabled={accessSaving}
                onChange={(e) =>
                  setAccessForm((cur) => ({ ...cur, maxActiveKeys: e.target.value }))
                }
              />
            </div>

            <AdminTextAreaField
              label="IP Whitelist (mỗi dòng 1 IPv4/IPv6 hoặc CIDR, để trống = không giới hạn)"
              placeholder={'1.2.3.4\n10.0.0.0/24'}
              value={accessForm.ipWhitelistText}
              disabled={accessSaving}
              onChange={(e) =>
                setAccessForm((cur) => ({ ...cur, ipWhitelistText: e.target.value }))
              }
            />

            <AdminField
              label="Ghi chú nội bộ (tùy chọn)"
              maxLength={500}
              value={accessForm.note}
              disabled={accessSaving}
              onChange={(e) => setAccessForm((cur) => ({ ...cur, note: e.target.value }))}
            />
          </div>
        )}
      </AdminModal>

      {/* Modal chi tiết API Key */}
      <AdminModal
        open={selectedKey !== null}
        title="Chi tiết Partner API Key"
        onClose={() => setSelectedKey(null)}
      >
        {selectedKey && (
          <AdminDetailGrid
            items={[
              { label: 'ID Key', value: <ShortId value={selectedKey.id} /> },
              { label: 'ID tài khoản', value: <ShortId value={selectedKey.accountId} /> },
              { label: 'Tên Key', value: selectedKey.name },
              { label: 'Prefix', value: selectedKey.keyPrefix },
              { label: 'Trạng thái', value: keyStatusLabel(selectedKey.status) },
              { label: 'Scopes', value: selectedKey.scopes.join(', ') || '-' },
              {
                label: 'Dùng gần nhất',
                value: selectedKey.lastUsedAt ? formatDateTime(selectedKey.lastUsedAt) : null,
              },
              {
                label: 'Hết hạn',
                value: selectedKey.expiresAt ? formatDateTime(selectedKey.expiresAt) : 'Không giới hạn',
              },
              {
                label: 'Thu hồi lúc',
                value: selectedKey.revokedAt ? formatDateTime(selectedKey.revokedAt) : null,
              },
              { label: 'Lý do thu hồi', value: selectedKey.revokeReason },
              {
                label: 'Xoay vòng từ Key',
                value: selectedKey.rotatedFromKeyId ? (
                  <ShortId value={selectedKey.rotatedFromKeyId} />
                ) : null,
              },
              { label: 'Ngày tạo', value: formatDateTime(selectedKey.createdAt) },
            ]}
          />
        )}
      </AdminModal>

      {/* Modal nhập lý do thu hồi Key -> mở ConfirmDialog */}
      <AdminModal
        open={revokingKey !== null && !revokeConfirmOpen}
        title={`Thu hồi API Key: ${revokingKey?.keyPrefix ?? ''}`}
        description="Key bị thu hồi sẽ lập tức mất hiệu lực và không thể khôi phục."
        onClose={() => {
          if (!revokeBusy) setRevokingKey(null);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setRevokingKey(null)}
              disabled={revokeBusy}
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={() => setRevokeConfirmOpen(true)}
              disabled={revokeBusy}
            >
              Tiếp tục xác nhận
            </Button>
          </>
        }
      >
        <AdminField
          label="Lý do thu hồi (tùy chọn, tối đa 255 ký tự)"
          maxLength={255}
          placeholder="VD: Phát hiện truy cập bất thường hoặc đối tác yêu cầu"
          value={revokeReason}
          onChange={(e) => setRevokeReason(e.target.value)}
        />
      </AdminModal>

      <ConfirmDialog
        open={revokeConfirmOpen && revokingKey !== null}
        title="Xác nhận thu hồi API Key"
        description={`Bạn chắc chắn muốn thu hồi key ${revokingKey?.keyPrefix} (${revokingKey?.name})?`}
        confirmLabel="Thu hồi ngay"
        loading={revokeBusy}
        onConfirm={() => void confirmRevokeKey()}
        onCancel={() => setRevokeConfirmOpen(false)}
      />

      <ConfirmDialog
        open={disablingPartner !== null}
        title="Tắt quyền Partner API"
        description={`Tắt quyền gọi Partner API V1 của ${disablingPartner?.account?.email ?? disablingPartner?.accountId}? Mọi request dùng API key của đối tác này sẽ bị chặn ngay.`}
        confirmLabel="Tắt quyền"
        loading={disablingBusy}
        onConfirm={() => void confirmDisablePartner()}
        onCancel={() => setDisablingPartner(null)}
      />
    </div>
  );
}
