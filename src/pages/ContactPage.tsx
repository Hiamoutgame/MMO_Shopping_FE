import { useState } from 'react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { ChatCircle, Envelope, Phone } from '@phosphor-icons/react';
import { ticketApi } from '../common/apis/ticketApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { loginPathFor } from '../common/libs/returnTo';
import { useAuthStore } from '../common/stores/useAuthStore';
import { Button } from '../components/Button/Button';
import { Input } from '../components/Input/Input';
import { Chip } from '../components/Chip/Chip';
import { InfoCard } from '../components/InfoCard/InfoCard';
import { PageContainer } from '../components/PageContainer/PageContainer';

function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? (
    <span id={id} className="text-xs font-medium text-rose-300" role="alert">
      {children}
    </span>
  ) : null;
}

export default function ContactPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{ subject?: string; message?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    const nextErrors: { subject?: string; message?: string } = {};

    if (!trimmedSubject) {
      nextErrors.subject = 'Vui lòng nhập tiêu đề.';
    } else if (trimmedSubject.length > 255) {
      nextErrors.subject = 'Tiêu đề tối đa 255 ký tự.';
    }
    if (!trimmedMessage) {
      nextErrors.message = 'Vui lòng nhập nội dung yêu cầu.';
    }

    if (nextErrors.subject || nextErrors.message) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError(null);
    setSubmitting(true);
    try {
      const res = await ticketApi.create({
        subject: trimmedSubject,
        message: trimmedMessage,
      });
      const ticketId = res.ticket?.id;
      if (ticketId) {
        navigate(generatePath(APP_CONSTANTS.ROUTES.TICKET_DETAIL, { ticketId }));
      } else {
        navigate(APP_CONSTANTS.ROUTES.TICKETS);
      }
    } catch (err) {
      setSubmitError(readApiError(err, 'Không thể gửi yêu cầu hỗ trợ.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageContainer className="flex flex-col gap-8">
      <header className="flex flex-col items-start gap-2.5">
        <Chip status="online">Hỗ trợ khách hàng</Chip>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-4xl">
          Liên hệ với chúng tôi
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-[#b4c2e0] sm:text-base">
          Chủ shop MMO Shopping hỗ trợ trực tiếp các vấn đề về bàn giao kênh TikTok, đơn buff tương tác và đối soát nạp ví.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <section className="galaxy-glass flex flex-col gap-6 rounded-2xl p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[#f1f5ff]">Gửi yêu cầu hỗ trợ</h2>
            {isAuthenticated && (
              <Link
                to={APP_CONSTANTS.ROUTES.TICKETS}
                className="text-xs font-semibold text-sky-300 hover:text-sky-200"
              >
                Xem các yêu cầu đã gửi →
              </Link>
            )}
          </div>

          {!isAuthenticated ? (
            <div className="flex flex-col items-start gap-4 rounded-xl border border-sky-300/20 bg-[#0b1328]/70 p-5">
              <p className="text-sm leading-relaxed text-[#b4c2e0]">
                Vui lòng đăng nhập để gửi yêu cầu hỗ trợ trực tiếp và theo dõi phản hồi từ quản trị viên trên hệ thống.
              </p>
              <Link to={loginPathFor(APP_CONSTANTS.ROUTES.CONTACT)}>
                <Button variant="primary" size="md">
                  Đăng nhập để gửi yêu cầu
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              {submitError && (
                <div
                  className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-200"
                  role="alert"
                >
                  {submitError}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label htmlFor="contact-subject" className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                  Tiêu đề
                </label>
                <Input
                  id="contact-subject"
                  placeholder="Cần hỗ trợ đơn kênh TikTok hoặc đơn Buff..."
                  value={subject}
                  maxLength={255}
                  disabled={submitting}
                  aria-invalid={Boolean(errors.subject)}
                  aria-describedby="subject-error"
                  onChange={(event) => {
                    setSubject(event.target.value);
                    setErrors((current) => ({ ...current, subject: undefined }));
                  }}
                />
                <FieldError id="subject-error">{errors.subject}</FieldError>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="contact-message" className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                  Nội dung yêu cầu
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  maxLength={5000}
                  disabled={submitting}
                  placeholder="Mô tả chi tiết mã đơn hàng hoặc vấn đề bạn đang gặp phải..."
                  value={message}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby="message-error"
                  onChange={(event) => {
                    setMessage(event.target.value);
                    setErrors((current) => ({ ...current, message: undefined }));
                  }}
                  className="w-full resize-none rounded-xl border border-sky-300/20 bg-[#060b18]/80 p-4 text-sm text-[#f1f5ff] outline-none transition-[border-color,box-shadow] placeholder:text-[#7c8eb5] focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 disabled:opacity-60"
                />
                <FieldError id="message-error">{errors.message}</FieldError>
              </div>

              <Button
                type="submit"
                size="lg"
                variant="primary"
                disabled={submitting}
                className="mt-1 w-full sm:w-auto sm:self-start"
              >
                {submitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
              </Button>
            </form>
          )}
        </section>

        <aside className="flex flex-col gap-4 lg:col-span-5">
          <InfoCard
            label="Hotline hỗ trợ"
            title="0866 398 902"
            desc="Hỗ trợ trực tiếp từ 8:00 - 22:00 hàng ngày"
            icon={<Phone size={20} weight="duotone" />}
          />
          <InfoCard
            label="Email kỹ thuật"
            title="support@mmoshopping.vn"
            desc="Tiếp nhận yêu cầu bảo hành và đối soát giao dịch"
            icon={<Envelope size={20} weight="duotone" />}
          />
          <InfoCard
            label="Zalo / Telegram"
            title="Chủ shop MMO Shopping"
            desc="Kênh trao đổi nhanh khi bàn giao kênh TikTok"
            icon={<ChatCircle size={20} weight="duotone" />}
          />
          <div className="galaxy-glass flex flex-col gap-2 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-[#f1f5ff]">Thời gian làm việc</h2>
            <p className="text-xs leading-relaxed text-[#b4c2e0]">
              Hệ thống nạp ví và đặt hàng hoạt động 24/7. Chủ shop trực tuyến hỗ trợ bàn giao và giải quyết khiếu nại từ 8:00 đến 23:00 mỗi ngày.
            </p>
          </div>
        </aside>
      </div>
    </PageContainer>
  );
}
