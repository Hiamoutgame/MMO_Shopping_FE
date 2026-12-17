import { useEffect, useState } from 'react';
import { adminIdentityApi } from '../../common/apis/adminApi';
import { fromDateTimeLocal, getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatDateTime } from '../../common/libs/formatter';
import { ACTIVITY_ACTION_LABELS, labelOf } from '../../common/libs/labels';
import type { ActivityAction, ActivityLog, ActivityLogQuery } from '../../common/models/admin';
import { AdminDetailGrid, AdminField, AdminSelectField } from '../../components/AdminForm/AdminForm';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { Pagination } from '../../components/Pagination/Pagination';
import { ShortId } from '../../components/ShortId/ShortId';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;

const ACTIVITY_ACTIONS: ActivityAction[] = [
  'LOGIN_SUCCESS',
  'LOGIN_FAILED',
  'LOGOUT',
  'PURCHASE',
  'DEPOSIT',
  'PASSWORD_CHANGED',
  'PROFILE_UPDATED',
  'IP_AUTO_BLOCKED',
  'ACCOUNT_AUTO_LOCKED',
];

function actionTone(action: ActivityAction): StatusTone {
  switch (action) {
    case 'LOGIN_SUCCESS':
    case 'PURCHASE':
    case 'DEPOSIT':
      return 'green';
    case 'LOGIN_FAILED':
    case 'IP_AUTO_BLOCKED':
    case 'ACCOUNT_AUTO_LOCKED':
      return 'red';
    default:
      return 'gray';
  }
}

export default function AdminActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);

  const [action, setAction] = useState<ActivityAction | ''>('');
  const [accountId, setAccountId] = useState('');
  const [ip, setIp] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [applied, setApplied] = useState<Omit<ActivityLogQuery, 'page' | 'pageSize'>>({});
  const [selected, setSelected] = useState<ActivityLog | null>(null);

  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  useEffect(() => {
    let cancelled = false;
    adminIdentityApi
      .activityLogs({
        page,
        pageSize: PAGE_SIZE,
        ...applied,
      })
      .then((res) => {
        if (cancelled) return;
        setLogs(res.items);
        setTotalPages(res.totalPages);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải nhật ký hoạt động.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, applied, reloadKey, setError, setLoading]);

  const applyFilters = () => {
    beginRequest();
    setPage(1);
    setApplied({
      action: action || undefined,
      accountId: accountId.trim() || undefined,
      ip: ip.trim() || undefined,
      from: fromDateTimeLocal(from),
      to: fromDateTimeLocal(to),
    });
    reload();
  };

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-[20px] font-extrabold text-white">Nhật ký hoạt động người dùng</h1>
        <p className="mt-1 text-[13px] text-[#94A3B8]">
          Theo dõi hành động của khách hàng (khác với nhật ký quản trị dành cho thao tác Admin).
        </p>
      </header>

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-6">
        <AdminSelectField
          label="Hành động"
          value={action}
          onChange={(e) => setAction(e.target.value as ActivityAction | '')}
          options={[
            { label: 'Tất cả hành động', value: '' },
            ...ACTIVITY_ACTIONS.map((a) => ({ label: labelOf(ACTIVITY_ACTION_LABELS, a), value: a })),
          ]}
        />
        <AdminField
          label="ID tài khoản"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
          placeholder="Mã tài khoản"
        />
        <AdminField
          label="IP (khớp chính xác)"
          value={ip}
          onChange={(e) => setIp(e.target.value)}
          placeholder="127.0.0.1"
        />
        <AdminField
          label="Từ ngày"
          type="datetime-local"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <AdminField
          label="Đến ngày"
          type="datetime-local"
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={applyFilters} className="h-9 w-full">
            Áp dụng
          </Button>
        </div>
      </section>

      {loading ? (
        <AdminLoading />
      ) : error ? (
        <AdminError message={error} onRetry={reload} />
      ) : logs.length === 0 ? (
        <AdminEmpty title="Chưa có nhật ký hoạt động" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[880px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Thời gian</th>
                <th className="px-4 py-3 font-semibold">Hành động</th>
                <th className="px-4 py-3 font-semibold">ID tài khoản</th>
                <th className="px-4 py-3 font-semibold">IP</th>
                <th className="px-4 py-3 font-semibold">Mã tham chiếu</th>
                <th className="px-4 py-3 text-right font-semibold">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(log.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={actionTone(log.action)} label={labelOf(ACTIVITY_ACTION_LABELS, log.action)} />
                  </td>
                  <td className="px-4 py-3 text-[12px] text-[#DCE4F8]">
                    <ShortId value={log.accountId} />
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[#94A3B8]">
                    {log.ipAddress ?? '-'}
                  </td>
                  <td className="px-4 py-3 font-mono text-[12px] text-[#94A3B8]">
                    {log.refType ? (
                      <span className="inline-flex items-center gap-1">
                        <span>{log.refType}</span>
                        {log.refId ? (
                          <>
                            <span>:</span>
                            <ShortId value={log.refId} />
                          </>
                        ) : null}
                      </span>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(log)}
                      className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                    >
                      Xem
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={(nextPage) => {
          if (nextPage === page) return;
          beginRequest();
          setPage(nextPage);
        }}
      />

      <AdminModal
        open={selected !== null}
        title="Chi tiết nhật ký hoạt động"
        onClose={() => setSelected(null)}
      >
        {selected && (
          <AdminDetailGrid
            items={[
              { label: 'ID', value: <ShortId value={selected.id} /> },
              { label: 'Hành động', value: labelOf(ACTIVITY_ACTION_LABELS, selected.action) },
              { label: 'ID tài khoản', value: <ShortId value={selected.accountId} /> },
              { label: 'Địa chỉ IP', value: selected.ipAddress },
              { label: 'Trình duyệt', value: selected.userAgent },
              {
                label: 'Mã tham chiếu',
                value: selected.refType ? (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <span>{selected.refType}</span>
                    {selected.refId ? (
                      <>
                        <span>:</span>
                        <ShortId value={selected.refId} />
                      </>
                    ) : null}
                  </span>
                ) : null,
              },
              { label: 'Thời gian', value: formatDateTime(selected.createdAt) },
              {
                label: 'Dữ liệu bổ sung',
                value: selected.metadata ? JSON.stringify(selected.metadata, null, 2) : null,
              },
            ]}
          />
        )}
      </AdminModal>
    </div>
  );
}
