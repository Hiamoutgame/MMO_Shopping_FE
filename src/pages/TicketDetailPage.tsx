import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowsClockwise, LockSimple, PaperPlaneTilt, WarningCircle } from '@phosphor-icons/react';
import { ticketApi } from '../common/apis/ticketApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { formatDateTime } from '../common/libs/formatter';
import { labelOf, TICKET_SENDER_LABELS, TICKET_STATUS_LABELS } from '../common/libs/labels';
import type { AdminTicket, TicketMessage, TicketStatus } from '../common/models/admin';
import { Button } from '../components/Button/Button';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { StatusBadge, type StatusTone } from '../components/StatusBadge/StatusBadge';

const POLL_INTERVAL_MS = 10_000;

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

function mergeMessages(existing: TicketMessage[], incoming: TicketMessage[]): TicketMessage[] {
  const byId = new Map<string, TicketMessage>();
  for (const item of existing) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of incoming) {
    if (item?.id) byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export default function TicketDetailPage() {
  const { ticketId = '' } = useParams<{ ticketId: string }>();

  const [ticket, setTicket] = useState<AdminTicket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(() => Boolean(ticketId));
  const [error, setError] = useState<string | null>(() =>
    ticketId ? null : 'Không tìm thấy mã yêu cầu hỗ trợ.',
  );
  const [reloadKey, setReloadKey] = useState(0);

  const [replyBody, setReplyBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const lastMessageIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    lastMessageIdRef.current = messages.length > 0 ? messages[messages.length - 1].id : undefined;
  }, [messages]);

  useEffect(() => {
    if (!ticketId) return;

    let cancelled = false;
    ticketApi
      .detail(ticketId)
      .then((res) => {
        if (cancelled) return;
        setTicket(res.ticket);
        setMessages(mergeMessages([], res.ticket.messages ?? []));
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(readApiError(err, 'Không thể tải chi tiết yêu cầu hỗ trợ.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ticketId, reloadKey]);

  const pollNewMessages = useCallback(async () => {
    if (!ticketId) return;
    try {
      const res = await ticketApi.messages(ticketId, lastMessageIdRef.current);
      if (res.messages.length > 0) {
        setMessages((prev) => mergeMessages(prev, res.messages));
      }
    } catch {
      // Bỏ qua lỗi tạm thời khi polling định kỳ.
    }
  }, [ticketId]);

  const isClosed = ticket?.status === 'CLOSED';

  useEffect(() => {
    if (!ticket || isClosed) return;

    const timer = window.setInterval(() => {
      if (!document.hidden) {
        void pollNewMessages();
      }
    }, POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (!document.hidden) {
        void pollNewMessages();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [ticket, isClosed, pollNewMessages]);

  const handleManualRefresh = async () => {
    if (!ticketId || refreshing) return;
    setRefreshing(true);
    try {
      const res = await ticketApi.detail(ticketId);
      setTicket(res.ticket);
      setMessages((prev) => mergeMessages(prev, res.ticket.messages ?? []));
      setError(null);
    } catch (err) {
      setSendError(readApiError(err, 'Không thể làm mới hội thoại.'));
    } finally {
      setRefreshing(false);
    }
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyBody.trim();
    if (!ticket || isClosed || !trimmed) return;

    setSending(true);
    setSendError(null);
    try {
      const created = await ticketApi.sendMessage(ticket.id, trimmed);
      setReplyBody('');
      if (created.message && typeof created.message.body === 'string') {
        setMessages((prev) => mergeMessages(prev, [created.message]));
      }
      const latest = await ticketApi.detail(ticket.id);
      setTicket(latest.ticket);
      if (latest.ticket.messages) {
        setMessages((prev) => mergeMessages(prev, latest.ticket.messages ?? []));
      }
    } catch (err) {
      setSendError(readApiError(err, 'Không thể gửi phản hồi.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <PageContainer className="max-w-4xl">
      <div>
        <Link
          to={APP_CONSTANTS.ROUTES.TICKETS}
          className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300 transition-colors hover:text-sky-200"
        >
          <ArrowLeft size={16} weight="bold" />
          Quay lại danh sách yêu cầu hỗ trợ
        </Link>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          <div className="galaxy-glass h-28 animate-pulse rounded-2xl p-6" />
          <div className="galaxy-glass h-64 animate-pulse rounded-2xl p-6" />
        </div>
      ) : error || !ticket ? (
        <EmptyState
          icon={<WarningCircle size={28} weight="duotone" />}
          title="Không thể mở yêu cầu hỗ trợ"
          description={error || 'Yêu cầu hỗ trợ không tồn tại hoặc bạn không có quyền truy cập.'}
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="primary" onClick={handleRetry}>
                Thử lại
              </Button>
              <Link to={APP_CONSTANTS.ROUTES.TICKETS}>
                <Button variant="secondary">Về danh sách yêu cầu</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <section className="galaxy-glass flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge
                  tone={ticketTone(ticket.status)}
                  label={labelOf(TICKET_STATUS_LABELS, ticket.status)}
                />
                <span className="font-mono text-xs text-[#64748b]">#{ticket.id.slice(0, 8)}</span>
              </div>
              <h1 className="mt-2 break-words text-xl font-extrabold text-[#f1f5ff] sm:text-2xl">
                {ticket.subject}
              </h1>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#94a3b8]">
                <span>Tạo lúc: {formatDateTime(ticket.createdAt)}</span>
                <span>Cập nhật: {formatDateTime(ticket.lastMessageAt || ticket.updatedAt)}</span>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleManualRefresh}
              disabled={refreshing}
              className="shrink-0 self-start"
            >
              <ArrowsClockwise size={15} className={refreshing ? 'animate-spin' : undefined} />
              {refreshing ? 'Đang tải...' : 'Làm mới'}
            </Button>
          </section>

          <section className="galaxy-glass flex flex-col gap-4 rounded-2xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#f1f5ff]">Nội dung trao đổi</h2>

            {messages.length === 0 ? (
              <p className="rounded-xl border border-white/10 bg-[#0b1328]/60 px-4 py-6 text-center text-sm text-[#94a3b8]">
                Chưa có tin nhắn nào trong yêu cầu này.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {messages.map((msg) => {
                  const isUser = msg.senderType === 'USER';
                  const isSystem = msg.senderType === 'SYSTEM';
                  return (
                    <div
                      key={msg.id}
                      className={
                        isUser
                          ? 'ml-auto w-full max-w-[92%] rounded-2xl border border-sky-400/25 bg-sky-500/10 p-4 sm:max-w-[82%]'
                          : isSystem
                            ? 'mx-auto w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center'
                            : 'mr-auto w-full max-w-[92%] rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4 sm:max-w-[82%]'
                      }
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#f1f5ff]">
                          {isUser ? 'Bạn' : labelOf(TICKET_SENDER_LABELS, msg.senderType)}
                        </span>
                        <span className="text-[#94a3b8]">{formatDateTime(msg.createdAt)}</span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#e2e8f0]">
                        {msg.body}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="galaxy-glass rounded-2xl p-5 sm:p-6">
            {isClosed ? (
              <div className="flex items-center gap-3 rounded-xl border border-slate-400/25 bg-slate-500/10 px-4 py-4 text-sm text-[#cbd5e1]">
                <LockSimple size={20} weight="duotone" className="shrink-0 text-[#94a3b8]" />
                <div>
                  <p className="font-bold text-[#f1f5ff]">Yêu cầu đã đóng</p>
                  <p className="mt-0.5 text-xs text-[#94a3b8]">
                    Không thể gửi thêm phản hồi cho yêu cầu này. Nếu cần hỗ trợ tiếp, vui lòng tạo yêu cầu mới.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendReply} className="flex flex-col gap-3">
                <label htmlFor="ticket-reply-input" className="text-sm font-bold text-[#f1f5ff]">
                  Gửi phản hồi
                </label>

                {sendError && (
                  <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                    {sendError}
                  </div>
                )}

                <textarea
                  id="ticket-reply-input"
                  rows={4}
                  maxLength={5000}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Nhập nội dung phản hồi cho quản trị viên..."
                  disabled={sending}
                  className="w-full rounded-xl border border-sky-300/20 bg-[#0b1328]/80 px-4 py-3 text-sm text-[#f1f5ff] placeholder:text-[#64748b] outline-none focus:border-sky-400 disabled:opacity-60"
                />

                <div className="flex justify-end">
                  <Button type="submit" variant="primary" disabled={sending || !replyBody.trim()}>
                    <PaperPlaneTilt size={16} weight="bold" />
                    {sending ? 'Đang gửi...' : 'Gửi phản hồi'}
                  </Button>
                </div>
              </form>
            )}
          </section>
        </>
      )}
    </PageContainer>
  );
}
