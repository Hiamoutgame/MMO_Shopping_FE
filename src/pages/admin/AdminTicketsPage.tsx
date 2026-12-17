import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowsClockwise, ChatCircleDots, PaperPlaneRight } from '@phosphor-icons/react';
import { adminSupportApi } from '../../common/apis/adminApi';
import { cn } from '../../common/libs/cn';
import { getAdminErrorMessage } from '../../common/libs/adminForm';
import { formatDateTime, formatShortId } from '../../common/libs/formatter';
import { labelOf, TICKET_SENDER_LABELS, TICKET_STATUS_LABELS } from '../../common/libs/labels';
import type { AdminTicket, TicketMessage, TicketStatus } from '../../common/models/admin';
import { AdminEmpty, AdminError, AdminLoading } from '../../components/AdminState/AdminState';
import { Button } from '../../components/Button/Button';
import { ShortId } from '../../components/ShortId/ShortId';
import { StatusBadge, type StatusTone } from '../../components/StatusBadge/StatusBadge';
import { useAdminRequestState } from '../../hooks/useAdminRequestState';
import { useDebounce } from '../../hooks/useDebounce';

const PAGE_SIZE = 20;

const TICKET_STATUSES: TicketStatus[] = [
  'OPEN',
  'PENDING_ADMIN',
  'PENDING_USER',
  'RESOLVED',
  'CLOSED',
];

const STATUS_FILTER_PILLS: Array<{ label: string; value: TicketStatus | '' }> = [
  { label: 'Tất cả', value: '' },
  { label: 'Mở', value: 'OPEN' },
  { label: 'Chờ admin', value: 'PENDING_ADMIN' },
  { label: 'Chờ khách', value: 'PENDING_USER' },
  { label: 'Đã giải quyết', value: 'RESOLVED' },
  { label: 'Đã đóng', value: 'CLOSED' },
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

function getCustomerDisplayName(ticket: AdminTicket): string {
  return (
    ticket.account?.displayName?.trim() ||
    ticket.account?.email ||
    formatShortId(ticket.accountId)
  );
}

function getInitials(name: string): string {
  const trimmed = name.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState<TicketStatus | ''>('');
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 300);

  const { loading, setLoading, error, setError, reloadKey, beginRequest, reload } =
    useAdminRequestState();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<AdminTicket | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState(false);

  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [replyBody, setReplyBody] = useState('');
  const [replying, setReplying] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = useCallback(() => {
    const el = messagesContainerRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }, []);

  const loadDetail = useCallback(
    async (ticketId: string) => {
      setDetailLoading(true);
      setDetailError(null);
      try {
        const res = await adminSupportApi.ticket(ticketId);
        setSelectedTicket(res.ticket);
        setTickets((prev) =>
          prev.map((item) =>
            item.id === res.ticket.id
              ? {
                  ...item,
                  status: res.ticket.status,
                  lastMessageAt: res.ticket.lastMessageAt,
                  updatedAt: res.ticket.updatedAt,
                  account: res.ticket.account ?? item.account,
                }
              : item,
          ),
        );
        scrollToBottom();
      } catch (err) {
        setDetailError(getAdminErrorMessage(err, 'Không thể tải tin nhắn hội thoại.'));
      } finally {
        setDetailLoading(false);
      }
    },
    [scrollToBottom],
  );

  useEffect(() => {
    let cancelled = false;
    adminSupportApi
      .tickets({
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter || undefined,
        search: debouncedSearch || undefined,
      })
      .then((res) => {
        if (cancelled) return;
        setTickets(res.items);
        setTotalPages(res.totalPages);
        setError(null);
        if (res.items.length > 0) {
          setSelectedId((current) => {
            if (current) return current;
            const first = res.items[0];
            setSelectedTicket(first);
            void loadDetail(first.id);
            return first.id;
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(getAdminErrorMessage(err, 'Không thể tải danh sách yêu cầu hỗ trợ.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, statusFilter, debouncedSearch, reloadKey, loadDetail, setError, setLoading]);

  const selectConversation = (ticket: AdminTicket) => {
    setSelectedId(ticket.id);
    setSelectedTicket(ticket);
    setMobileShowChat(true);
    setStatusError(null);
    setDetailError(null);
    setReplyBody('');
    void loadDetail(ticket.id);
  };

  const handleStatusChange = async (nextStatus: TicketStatus) => {
    if (!selectedTicket || nextStatus === selectedTicket.status) return;
    setUpdatingStatus(true);
    setStatusError(null);
    try {
      const res = await adminSupportApi.updateStatus(selectedTicket.id, nextStatus);
      setSelectedTicket((prev) => (prev ? { ...prev, status: res.ticket.status } : prev));
      setTickets((prev) =>
        prev.map((item) =>
          item.id === selectedTicket.id ? { ...item, status: res.ticket.status } : item,
        ),
      );
      await loadDetail(selectedTicket.id);
    } catch (err) {
      setStatusError(getAdminErrorMessage(err, 'Không thể cập nhật trạng thái yêu cầu.'));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket || !replyBody.trim() || selectedTicket.status === 'CLOSED') return;
    setReplying(true);
    setDetailError(null);
    try {
      await adminSupportApi.reply(selectedTicket.id, { body: replyBody.trim() });
      setReplyBody('');
      await loadDetail(selectedTicket.id);
    } catch (err) {
      setDetailError(getAdminErrorMessage(err, 'Không thể gửi phản hồi.'));
    } finally {
      setReplying(false);
    }
  };

  const activeTicket =
    selectedTicket && selectedTicket.id === selectedId
      ? selectedTicket
      : tickets.find((item) => item.id === selectedId) ?? selectedTicket;

  const messages = sortMessagesAsc(activeTicket?.messages);
  const allowedTransitions = activeTicket ? VALID_TRANSITIONS[activeTicket.status] ?? [] : [];

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-[20px] font-extrabold text-white">Yêu cầu hỗ trợ</h1>
        <p className="mt-1 text-[13px] text-[#94A3B8]">
          Hộp thư hỗ trợ khách hàng 2 cột: tìm kiếm, lọc trạng thái và phản hồi trực tiếp.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:h-[calc(100vh-11rem)] lg:min-h-[540px] lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Cột trái: Danh sách hội thoại */}
        <section
          className={cn(
            'flex min-h-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0B1020]',
            mobileShowChat ? 'hidden lg:flex' : 'flex',
          )}
        >
          <div className="flex flex-col gap-3 border-b border-white/10 p-3.5">
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                beginRequest();
                setPage(1);
                setSearchInput(e.target.value);
              }}
              placeholder="Tìm tiêu đề, tên/email khách, mã ticket..."
              className="h-9 w-full rounded-[10px] border border-white/10 bg-[#07080D] px-3 text-[13px] text-[#F8FAFC] placeholder-[#566079] outline-none focus:border-[#0EA5FF]"
            />
            <div className="flex flex-wrap gap-1.5">
              {STATUS_FILTER_PILLS.map((pill) => {
                const active = statusFilter === pill.value;
                return (
                  <button
                    key={pill.value || 'ALL'}
                    type="button"
                    onClick={() => {
                      if (statusFilter === pill.value) return;
                      beginRequest();
                      setPage(1);
                      setStatusFilter(pill.value);
                    }}
                    className={cn(
                      'cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors',
                      active
                        ? 'bg-[#0EA5FF] text-slate-950'
                        : 'border border-white/10 bg-[#07080D] text-[#94A3B8] hover:border-white/20 hover:text-white',
                    )}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2">
            {loading ? (
              <AdminLoading />
            ) : error ? (
              <AdminError message={error} onRetry={reload} />
            ) : tickets.length === 0 ? (
              <AdminEmpty title="Chưa có yêu cầu hỗ trợ nào" />
            ) : (
              <div className="flex flex-col gap-1.5">
                {tickets.map((ticket) => {
                  const isSelected = ticket.id === selectedId;
                  const displayName = getCustomerDisplayName(ticket);
                  const timeLabel = formatDateTime(ticket.lastMessageAt || ticket.updatedAt);

                  return (
                    <div
                      key={ticket.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => selectConversation(ticket)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          selectConversation(ticket);
                        }
                      }}
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-colors outline-none',
                        isSelected
                          ? 'border-[#0EA5FF]/50 bg-[#0EA5FF]/10'
                          : 'border-transparent hover:border-white/10 hover:bg-white/[0.03]',
                      )}
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0EA5FF]/30 to-[#7C3DFF]/30 font-bold text-[13px] text-[#F8FAFC] ring-1 ring-white/10">
                        {getInitials(displayName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[13px] font-bold text-[#F8FAFC]">
                            {displayName}
                          </span>
                          <span className="shrink-0 text-[10px] text-[#7F8BA5]">{timeLabel}</span>
                        </div>
                        <p className="mt-0.5 truncate text-[12px] font-medium text-[#DCE4F8]">
                          {ticket.subject}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <StatusBadge
                            tone={ticketTone(ticket.status)}
                            label={labelOf(TICKET_STATUS_LABELS, ticket.status)}
                          />
                          <ShortId value={ticket.id} className="text-[10px] text-[#7F8BA5]" />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/10 bg-[#07080D]/60 px-3 py-2 text-xs">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  beginRequest();
                  setPage((p) => Math.max(1, p - 1));
                }}
                className="cursor-pointer rounded-lg border border-white/10 px-2.5 py-1 font-semibold text-[#DCE4F8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Trước
              </button>
              <span className="font-mono text-[#94A3B8]">
                Trang {page}/{totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => {
                  beginRequest();
                  setPage((p) => Math.min(totalPages, p + 1));
                }}
                className="cursor-pointer rounded-lg border border-white/10 px-2.5 py-1 font-semibold text-[#DCE4F8] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Sau
              </button>
            </div>
          )}
        </section>

        {/* Cột phải: Khung chat chi tiết */}
        <section
          className={cn(
            'flex min-h-[540px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0C101CEE] lg:min-h-0',
            mobileShowChat ? 'flex' : 'hidden lg:flex',
          )}
        >
          {!activeTicket ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-[#0B1020] text-[#0EA5FF]">
                <ChatCircleDots size={24} weight="duotone" />
              </div>
              <h2 className="mt-3 text-[15px] font-bold text-white">Chọn một hội thoại</h2>
              <p className="mt-1 max-w-sm text-[13px] text-[#94A3B8]">
                Chọn yêu cầu hỗ trợ ở danh sách bên trái để xem nội dung trao đổi và trả lời khách hàng.
              </p>
            </div>
          ) : (
            <>
              {/* Header hội thoại */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B1020] px-4 py-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[10px] border border-white/10 px-2.5 text-xs font-bold text-[#DCE4F8] hover:border-white/25 lg:hidden"
                  >
                    <ArrowLeft size={14} />
                    <span>Quay lại danh sách</span>
                  </button>

                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0EA5FF]/35 to-[#7C3DFF]/35 font-bold text-sm text-white ring-1 ring-white/15">
                    {getInitials(getCustomerDisplayName(activeTicket))}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14px] font-bold text-white">
                        {getCustomerDisplayName(activeTicket)}
                      </span>
                      {activeTicket.account?.displayName && activeTicket.account?.email && (
                        <span className="truncate text-[12px] text-[#94A3B8]">
                          ({activeTicket.account.email})
                        </span>
                      )}
                      <select
                        aria-label="Đổi trạng thái yêu cầu hỗ trợ"
                        value={activeTicket.status}
                        disabled={updatingStatus}
                        onChange={(e) => void handleStatusChange(e.target.value as TicketStatus)}
                        className="h-8 cursor-pointer rounded-[10px] border border-white/15 bg-[#07080D] px-2.5 text-[12px] font-bold text-[#F8FAFC] outline-none focus:border-[#0EA5FF] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {TICKET_STATUSES.map((status) => {
                          const disabled =
                            status !== activeTicket.status && !allowedTransitions.includes(status);
                          return (
                            <option key={status} value={status} disabled={disabled}>
                              {labelOf(TICKET_STATUS_LABELS, status)}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#94A3B8]">
                      <span className="truncate font-semibold text-[#DCE4F8]">
                        {activeTicket.subject}
                      </span>
                      <span>·</span>
                      <ShortId value={activeTicket.id} className="text-[11px] text-[#7F8BA5]" />
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={detailLoading}
                  onClick={() => void loadDetail(activeTicket.id)}
                  className="shrink-0"
                >
                  <ArrowsClockwise
                    size={15}
                    className={cn(detailLoading && 'animate-spin')}
                    aria-hidden="true"
                  />
                  <span>{detailLoading ? 'Đang tải...' : 'Tải tin nhắn'}</span>
                </Button>
              </div>

              {/* Dải ghi chú không realtime */}
              <div className="border-b border-white/10 bg-[#07080D]/80 px-4 py-2 text-[11px] text-[#94A3B8]">
                Hệ thống không cập nhật realtime — bấm <strong className="text-[#DCE4F8]">Tải tin nhắn</strong> để xem phản hồi mới từ khách.
              </div>

              {statusError && (
                <div
                  role="alert"
                  className="border-b border-rose-500/30 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200"
                >
                  {statusError}
                </div>
              )}

              {/* Khung tin nhắn */}
              <div
                ref={messagesContainerRef}
                className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
              >
                {detailLoading && messages.length === 0 ? (
                  <AdminLoading />
                ) : detailError && messages.length === 0 ? (
                  <AdminError
                    message={detailError}
                    onRetry={() => void loadDetail(activeTicket.id)}
                  />
                ) : messages.length === 0 ? (
                  <AdminEmpty
                    title="Chưa có tin nhắn nào"
                    description="Hãy gửi phản hồi đầu tiên cho khách hàng ở khung bên dưới."
                  />
                ) : (
                  <>
                    {detailError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200"
                      >
                        {detailError}
                      </div>
                    )}
                    {messages.map((msg) => {
                      if (msg.senderType === 'SYSTEM') {
                        return (
                          <div key={msg.id} className="flex justify-center">
                            <div className="max-w-[85%] rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-center text-[11px] text-[#94A3B8]">
                              <span className="font-semibold text-[#DCE4F8]">
                                {labelOf(TICKET_SENDER_LABELS, msg.senderType)}:
                              </span>{' '}
                              <span className="whitespace-pre-wrap">{msg.body}</span>
                              <span className="ml-2 font-mono text-[10px] text-[#566079]">
                                {formatDateTime(msg.createdAt)}
                              </span>
                            </div>
                          </div>
                        );
                      }

                      const isAdmin = msg.senderType === 'ADMIN';
                      return (
                        <div
                          key={msg.id}
                          className={cn('flex flex-col', isAdmin ? 'items-end' : 'items-start')}
                        >
                          <div
                            className={cn(
                              'max-w-[82%] rounded-2xl border px-3.5 py-2.5 text-[13px]',
                              isAdmin
                                ? 'border-[#0EA5FF]/40 bg-[#0EA5FF]/15 text-[#F8FAFC]'
                                : 'border-white/10 bg-[#0B1020] text-[#DCE4F8]',
                            )}
                          >
                            <div className="mb-1 flex items-center justify-between gap-4 text-[11px] text-[#94A3B8]">
                              <strong className={isAdmin ? 'text-sky-300' : 'text-white'}>
                                {labelOf(TICKET_SENDER_LABELS, msg.senderType)}
                              </strong>
                              <span className="font-mono text-[10px]">
                                {formatDateTime(msg.createdAt)}
                              </span>
                            </div>
                            <p className="whitespace-pre-wrap break-words leading-relaxed">
                              {msg.body}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
              </div>

              {/* Ô gửi phản hồi */}
              <div className="border-t border-white/10 bg-[#0B1020] p-3.5">
                {activeTicket.status === 'CLOSED' ? (
                  <div className="rounded-xl border border-white/10 bg-[#07080D] px-3.5 py-2.5 text-xs text-[#94A3B8]">
                    Yêu cầu hỗ trợ đã đóng, hệ thống không nhận tin nhắn mới. Hãy đổi trạng thái sang{' '}
                    <strong className="text-[#DCE4F8]">Mới mở</strong> ở dropdown cạnh tên khách nếu cần trả lời tiếp.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <textarea
                      rows={3}
                      value={replyBody}
                      disabled={replying}
                      onChange={(e) => setReplyBody(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                          e.preventDefault();
                          void handleSendReply();
                        }
                      }}
                      placeholder="Nhập nội dung phản hồi... (Ctrl+Enter để gửi nhanh)"
                      className="w-full resize-none rounded-xl border border-white/10 bg-[#07080D] p-3 text-[13px] text-[#F8FAFC] placeholder-[#566079] outline-none focus:border-[#0EA5FF] disabled:opacity-50"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#7F8BA5]">
                        Sau khi gửi, trạng thái tự chuyển sang Chờ khách trả lời.
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        disabled={replying || !replyBody.trim()}
                        onClick={() => void handleSendReply()}
                      >
                        <PaperPlaneRight size={14} weight="fill" aria-hidden="true" />
                        <span>{replying ? 'Đang gửi...' : 'Gửi phản hồi'}</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
