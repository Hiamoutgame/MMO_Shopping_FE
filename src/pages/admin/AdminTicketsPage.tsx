import { useEffect, useState } from 'react';
import { adminIdentityApi, adminSupportApi } from '../../common/apis/adminApi';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatDateTime } from '../../common/libs/formatter';
import { labelOf, TICKET_SENDER_LABELS, TICKET_STATUS_LABELS } from '../../common/libs/labels';
import type { AdminTicket, TicketMessage, TicketStatus } from '../../common/models/admin';
import { AdminField, AdminSelectField, AdminTextAreaField } from '../../components/AdminForm/AdminForm';
import { AdminModal } from '../../components/AdminModal/AdminModal';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { Pagination } from '../../components/Pagination/Pagination';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';

const PAGE_SIZE = 20;
const TICKET_STATUSES: TicketStatus[] = [
  'OPEN',
  'PENDING_ADMIN',
  'PENDING_USER',
  'RESOLVED',
  'CLOSED',
];

const VALID_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ['PENDING_ADMIN', 'PENDING_USER', 'RESOLVED', 'CLOSED'],
  PENDING_ADMIN: ['PENDING_USER', 'RESOLVED', 'CLOSED'],
  PENDING_USER: ['PENDING_ADMIN', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['OPEN', 'PENDING_ADMIN', 'CLOSED'],
  CLOSED: ['OPEN'],
};

function ticketTone(status: TicketStatus): StatusTone {
  switch (status) {
    case 'RESOLVED':
      return 'green';
    case 'OPEN':
    case 'PENDING_ADMIN':
      return 'amber';
    case 'PENDING_USER':
      return 'blue';
    case 'CLOSED':
    default:
      return 'gray';
  }
}

function sortMessagesAsc(messages?: TicketMessage[]): TicketMessage[] {
  if (!messages) return [];
  return [...messages].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [emailMap, setEmailMap] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState<TicketStatus | ''>('');
  const [accountInput, setAccountInput] = useState('');
  const [appliedAccountId, setAppliedAccountId] = useState('');
  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selected, setSelected] = useState<AdminTicket | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);
  const [nextStatus, setNextStatus] = useState<TicketStatus>('OPEN');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    let cancelled = false;
    adminSupportApi
      .tickets({
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter || undefined,
        accountId: appliedAccountId || undefined,
      })
      .then(async (res) => {
        if (cancelled) return;
        setTickets(res.items);
        setTotalPages(res.totalPages);
        setError(null);

        const uniqueIds = Array.from(new Set(res.items.map((t) => t.accountId).filter(Boolean)));
        const entries: Array<[string, string]> = [];
        await Promise.all(
          uniqueIds.map(async (accountId) => {
            try {
              const acc = await adminIdentityApi.account(accountId);
              entries.push([accountId, acc.account.email]);
            } catch {
              // Bỏ qua nếu account không tải được.
            }
          }),
        );
        if (!cancelled && entries.length > 0) {
          setEmailMap((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải danh sách ticket.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, statusFilter, appliedAccountId, reloadKey, setError, setLoading]);

  const selectedId = selected?.id ?? null;

  // Backend không có realtime -> tải lại định kỳ 10s khi đang mở modal chi tiết.
  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    const timer = setInterval(() => {
      adminSupportApi
        .ticket(selectedId)
        .then((res) => {
          if (cancelled) return;
          setSelected(res.ticket);
          setNextStatus(VALID_TRANSITIONS[res.ticket.status]?.[0] ?? res.ticket.status);
        })
        .catch(() => undefined);
    }, 10000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [selectedId]);

  const openTicket = async (ticket: AdminTicket) => {
    setSelected(ticket);
    setDetailLoading(true);
    setDetailError(null);
    setReplyBody('');
    setNextStatus(VALID_TRANSITIONS[ticket.status]?.[0] ?? ticket.status);
    try {
      const res = await adminSupportApi.ticket(ticket.id);
      setSelected(res.ticket);
      setNextStatus(VALID_TRANSITIONS[res.ticket.status]?.[0] ?? res.ticket.status);
    } catch (err) {
      setDetailError(getAdminErrorMessage(err, 'Không thể tải chi tiết ticket.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshDetail = async () => {
    if (!selected) return;
    setDetailLoading(true);
    setDetailError(null);
    try {
      const res = await adminSupportApi.ticket(selected.id);
      setSelected(res.ticket);
      setNextStatus(VALID_TRANSITIONS[res.ticket.status]?.[0] ?? res.ticket.status);
    } catch (err) {
      setDetailError(getAdminErrorMessage(err, 'Không thể tải lại ticket.'));
    } finally {
      setDetailLoading(false);
    }
  };

  const sendReply = async () => {
    if (!selected || !replyBody.trim() || selected.status === 'CLOSED') return;
    setReplying(true);
    setDetailError(null);
    try {
      await adminSupportApi.reply(selected.id, { body: replyBody.trim() });
      setReplyBody('');
      await refreshDetail();
      reload();
    } catch (err) {
      setDetailError(getAdminErrorMessage(err, 'Không thể gửi phản hồi.'));
    } finally {
      setReplying(false);
    }
  };

  const changeTicketStatus = async () => {
    if (!selected) return;
    setUpdatingStatus(true);
    setDetailError(null);
    try {
      await adminSupportApi.updateStatus(selected.id, nextStatus);
      await refreshDetail();
      reload();
    } catch (err) {
      setDetailError(getAdminErrorMessage(err, 'Không thể đổi trạng thái ticket.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const applyFilter = () => {
    beginRequest();
    setPage(1);
    setAppliedAccountId(accountInput.trim());
    reload();
  };

  const allowedTransitions = selected ? VALID_TRANSITIONS[selected.status] ?? [] : [];
  const messages = sortMessagesAsc(selected?.messages);

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-[20px] font-extrabold text-white">Yêu cầu hỗ trợ</h1>
        <p className="mt-1 text-[13px] text-[#94A3B8]">
          Tiếp nhận, phản hồi và chuyển trạng thái yêu cầu hỗ trợ của khách hàng.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-[#0B1020] p-4 md:grid-cols-3">
        <AdminField
          label="ID tài khoản"
          value={accountInput}
          onChange={(e) => setAccountInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && applyFilter()}
          placeholder="Mã tài khoản khách hàng (tùy chọn)"
        />
        <AdminSelectField
          label="Trạng thái"
          value={statusFilter}
          onChange={(e) => {
            beginRequest();
            setPage(1);
            setStatusFilter(e.target.value as TicketStatus | '');
          }}
          options={[
            { label: 'Tất cả trạng thái', value: '' },
            ...TICKET_STATUSES.map((s) => ({ label: labelOf(TICKET_STATUS_LABELS, s), value: s })),
          ]}
        />
        <div className="flex items-end">
          <Button variant="secondary" size="sm" onClick={applyFilter} className="h-9 w-full">
            Áp dụng
          </Button>
        </div>
      </section>

      {error && <AdminError message={error} onRetry={reload} />}

      {loading ? (
        <AdminLoading />
      ) : tickets.length === 0 ? (
        <AdminEmpty title="Chưa có yêu cầu hỗ trợ nào" />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[840px] text-left text-[13px]">
            <thead className="border-b border-white/10 bg-[#0B1020] text-[11px] uppercase tracking-wider text-[#566079]">
              <tr>
                <th className="px-4 py-3 font-semibold">Tiêu đề</th>
                <th className="px-4 py-3 font-semibold">Khách hàng</th>
                <th className="px-4 py-3 font-semibold">Trạng thái</th>
                <th className="px-4 py-3 font-semibold">Tin nhắn cuối</th>
                <th className="px-4 py-3 font-semibold">Tạo lúc</th>
                <th className="px-4 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tickets.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3 font-bold text-[#DCE4F8]">{t.subject}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    <div>{emailMap[t.accountId] || '-'}</div>
                    <div className="font-mono text-[11px] text-[#566079]">
                      {t.accountId.slice(0, 8)}...
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge tone={ticketTone(t.status)} label={labelOf(TICKET_STATUS_LABELS, t.status)} />
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {t.lastMessageAt ? formatDateTime(t.lastMessageAt) : '-'}
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8]">{formatDateTime(t.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void openTicket(t)}
                      className="text-[12px] font-bold text-[#0EA5FF] hover:underline cursor-pointer"
                    >
                      Mở &amp; Trả lời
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
        title={selected ? `Yêu cầu hỗ trợ: ${selected.subject}` : ''}
        description={
          selected
            ? `Khách: ${emailMap[selected.accountId] || selected.accountId} · Tự động làm mới mỗi 10s`
            : undefined
        }
        onClose={() => setSelected(null)}
      >
        {selected && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#07080D] p-3">
              <div className="flex items-center gap-2">
                <StatusBadge
                  tone={ticketTone(selected.status)}
                  label={labelOf(TICKET_STATUS_LABELS, selected.status)}
                />
                <span className="font-mono text-[11px] text-[#566079]">#{selected.id}</span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={detailLoading}
                onClick={() => void refreshDetail()}
              >
                {detailLoading ? 'Đang tải...' : 'Tải lại tin nhắn'}
              </Button>
            </div>

            {detailError && <AdminError message={detailError} onRetry={() => void refreshDetail()} />}

            <div className="flex max-h-72 flex-col gap-2.5 overflow-y-auto rounded-xl border border-white/10 bg-[#07080D] p-3.5">
              {detailLoading && messages.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">Đang tải hội thoại...</p>
              ) : messages.length === 0 ? (
                <p className="text-xs text-[#7F8BA5]">Chưa có tin nhắn nào.</p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-3 text-xs ${
                      msg.senderType === 'ADMIN'
                        ? 'border-sky-400/30 bg-sky-500/10'
                        : msg.senderType === 'SYSTEM'
                          ? 'border-white/10 bg-white/5'
                          : 'border-white/10 bg-[#0B1020]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-[11px] text-[#94A3B8]">
                      <strong className="text-white">{labelOf(TICKET_SENDER_LABELS, msg.senderType)}</strong>
                      <span className="font-mono">{formatDateTime(msg.createdAt)}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-[#DCE4F8]">{msg.body}</p>
                  </div>
                ))
              )}
            </div>

            {selected.status === 'CLOSED' ? (
              <div className="rounded-xl border border-white/10 bg-[#07080D] p-3 text-xs text-[#94A3B8]">
                Yêu cầu hỗ trợ đã đóng, hệ thống không nhận tin nhắn mới. Hãy mở lại nếu cần trả lời tiếp.
              </div>
            ) : (
              <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#07080D] p-3.5">
                <AdminTextAreaField
                  label="Phản hồi khách (sau khi gửi sẽ chuyển sang chờ khách trả lời)"
                  value={replyBody}
                  disabled={replying}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Nhập nội dung phản hồi..."
                />
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    disabled={replying || !replyBody.trim()}
                    onClick={() => void sendReply()}
                  >
                    {replying ? 'Đang gửi...' : 'Gửi phản hồi'}
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-[#07080D] p-3.5">
              <AdminSelectField
                label="Chuyển trạng thái hợp lệ"
                value={nextStatus}
                disabled={updatingStatus || allowedTransitions.length === 0}
                onChange={(e) => setNextStatus(e.target.value as TicketStatus)}
                options={allowedTransitions.map((s) => ({
                  label: labelOf(TICKET_STATUS_LABELS, s),
                  value: s,
                }))}
                className="min-w-56 flex-1"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={updatingStatus || allowedTransitions.length === 0}
                onClick={() => void changeTicketStatus()}
              >
                {updatingStatus ? 'Đang cập nhật...' : 'Cập nhật trạng thái'}
              </Button>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
