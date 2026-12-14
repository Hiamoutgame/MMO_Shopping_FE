import { useEffect, useState } from 'react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { ChatCircleDots, Plus, WarningCircle } from '@phosphor-icons/react';
import { ticketApi } from '../common/apis/ticketApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { formatDateTime } from '../common/libs/formatter';
import { labelOf, TICKET_STATUS_LABELS } from '../common/libs/labels';
import type { AdminTicket, TicketStatus } from '../common/models/admin';
import { AdminModal } from '../components/AdminModal/AdminModal';
import { Button } from '../components/Button/Button';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { Input } from '../components/Input/Input';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { Pagination } from '../components/Pagination/Pagination';
import { StatusBadge, type StatusTone } from '../components/StatusBadge/StatusBadge';

const PAGE_SIZE = 15;
const TICKET_STATUSES: TicketStatus[] = [
  'OPEN',
  'PENDING_ADMIN',
  'PENDING_USER',
  'RESOLVED',
  'CLOSED',
];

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

export default function TicketsPage() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState<TicketStatus | ''>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    ticketApi
      .list({
        page,
        pageSize: PAGE_SIZE,
        status: statusFilter || undefined,
      })
      .then((res) => {
        if (cancelled) return;
        setTickets(res.items);
        setTotalPages(res.totalPages);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(readApiError(err, 'Không thể tải danh sách yêu cầu hỗ trợ.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, statusFilter, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const openCreateModal = () => {
    setSubject('');
    setMessage('');
    setFormError(null);
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();

    if (!trimmedSubject) {
      setFormError('Vui lòng nhập tiêu đề yêu cầu.');
      return;
    }
    if (trimmedSubject.length > 255) {
      setFormError('Tiêu đề tối đa 255 ký tự.');
      return;
    }
    if (!trimmedMessage) {
      setFormError('Vui lòng nhập nội dung chi tiết.');
      return;
    }

    setCreating(true);
    setFormError(null);
    try {
      const res = await ticketApi.create({
        subject: trimmedSubject,
        message: trimmedMessage,
      });
      setCreateOpen(false);
      const targetId = res.ticket?.id;
      if (targetId) {
        navigate(generatePath(APP_CONSTANTS.ROUTES.TICKET_DETAIL, { ticketId: targetId }));
      } else {
        handleRetry();
      }
    } catch (err) {
      setFormError(readApiError(err, 'Không thể tạo yêu cầu hỗ trợ.'));
    } finally {
      setCreating(false);
    }
  };

  return (
    <PageContainer className="max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#f1f5ff] sm:text-3xl">Yêu cầu hỗ trợ</h1>
          <p className="mt-1 text-sm text-[#94a3b8]">
            Gửi yêu cầu mới và theo dõi phản hồi trực tiếp từ quản trị viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setStatusFilter(e.target.value as TicketStatus | '');
            }}
            className="h-10 rounded-full border border-sky-300/20 bg-[#0b1328]/80 px-4 text-sm text-[#f1f5ff] outline-none focus:border-sky-400"
          >
            <option value="">Tất cả trạng thái</option>
            {TICKET_STATUSES.map((status) => (
              <option key={status} value={status}>
                {labelOf(TICKET_STATUS_LABELS, status)}
              </option>
            ))}
          </select>

          <Button variant="primary" size="md" onClick={openCreateModal}>
            <Plus size={16} weight="bold" />
            Tạo yêu cầu mới
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="galaxy-glass h-24 animate-pulse rounded-2xl p-5" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<WarningCircle size={28} weight="duotone" />}
          title="Không thể tải yêu cầu hỗ trợ"
          description={error}
          action={
            <Button variant="primary" onClick={handleRetry}>
              Thử lại
            </Button>
          }
        />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<ChatCircleDots size={28} weight="duotone" />}
          title="Chưa có yêu cầu hỗ trợ nào"
          description={
            statusFilter
              ? 'Không có yêu cầu nào khớp với trạng thái đã chọn.'
              : 'Nếu bạn cần hỗ trợ về đơn hàng hoặc tài khoản, hãy tạo yêu cầu mới.'
          }
          action={
            <Button variant="primary" onClick={openCreateModal}>
              Tạo yêu cầu mới
            </Button>
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          {tickets.map((ticket) => (
            <Link
              key={ticket.id}
              to={generatePath(APP_CONSTANTS.ROUTES.TICKET_DETAIL, { ticketId: ticket.id })}
              className="galaxy-glass flex flex-col gap-3 rounded-2xl p-5 transition-colors hover:border-sky-300/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusBadge
                    tone={ticketTone(ticket.status)}
                    label={labelOf(TICKET_STATUS_LABELS, ticket.status)}
                  />
                  <span className="font-mono text-xs text-[#64748b]">#{ticket.id.slice(0, 8)}</span>
                </div>
                <h2 className="mt-2 truncate text-base font-bold text-[#f1f5ff]">
                  {ticket.subject}
                </h2>
                <p className="mt-1 text-xs text-[#94a3b8]">
                  Cập nhật: {formatDateTime(ticket.lastMessageAt || ticket.updatedAt || ticket.createdAt)}
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold text-sky-300">Xem hội thoại →</span>
            </Link>
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={(nextPage) => {
          setLoading(true);
          setPage(nextPage);
        }}
      />

      <AdminModal open={createOpen} title="Tạo yêu cầu hỗ trợ mới" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          {formError && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {formError}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ticket-create-subject" className="text-xs font-semibold text-[#b4c2e0]">
              Tiêu đề
            </label>
            <Input
              id="ticket-create-subject"
              placeholder="Ví dụ: Cần hỗ trợ kiểm tra đơn hàng..."
              value={subject}
              maxLength={255}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ticket-create-message" className="text-xs font-semibold text-[#b4c2e0]">
              Nội dung chi tiết
            </label>
            <textarea
              id="ticket-create-message"
              rows={5}
              maxLength={5000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Mô tả rõ vấn đề bạn đang gặp phải..."
              className="w-full rounded-xl border border-sky-300/20 bg-[#0b1328]/80 px-4 py-3 text-sm text-[#f1f5ff] placeholder:text-[#64748b] outline-none focus:border-sky-400"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateOpen(false)}
              disabled={creating}
            >
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </Button>
          </div>
        </form>
      </AdminModal>
    </PageContainer>
  );
}
