import { useState } from 'react';
import { ChatCircle, CheckCircle, Envelope, Phone } from '@phosphor-icons/react';
import { contactSchema } from '../common/libs/validation';
import { Button } from '../components/Button/Button';
import { Input } from '../components/Input/Input';
import { Chip } from '../components/Chip/Chip';
import { InfoCard } from '../components/InfoCard/InfoCard';
import { PageContainer } from '../components/PageContainer/PageContainer';

const initialFormData = { fullName: '', email: '', subject: '', message: '' };

function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? (
    <span id={id} className="text-xs font-medium text-rose-600" role="alert">
      {children}
    </span>
  ) : null;
}

export default function ContactPage() {
  const [formData, setFormData] = useState(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const updateField = (field: keyof typeof initialFormData, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
    setSubmitted(false);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setErrors({});
    const result = contactSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        if (issue.path[0]) fieldErrors[issue.path[0] as string] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }
    setSubmitted(true);
    setFormData(initialFormData);
  };

  return (
    <PageContainer className="flex flex-col gap-8">
      <header className="flex flex-col items-start gap-2.5">
        <Chip status="online">Hỗ trợ khách hàng</Chip>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Liên hệ với chúng tôi
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Chủ shop MMO Shopping hỗ trợ trực tiếp các vấn đề về bàn giao kênh TikTok, đơn buff tương tác và đối soát nạp ví.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
        <section className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
          <h2 className="text-xl font-bold text-slate-900">Gửi yêu cầu hỗ trợ</h2>

          {submitted && (
            <div
              className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
              role="status"
            >
              <CheckCircle size={20} weight="fill" className="mt-0.5 shrink-0 text-emerald-600" />
              <span>
                Yêu cầu hỗ trợ đã được ghi nhận. Chủ shop sẽ phản hồi qua email trong thời gian sớm nhất.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="contact-full-name" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Họ và tên
                </label>
                <Input
                  id="contact-full-name"
                  placeholder="Nguyễn Văn A"
                  value={formData.fullName}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby="full-name-error"
                  onChange={(event) => updateField('fullName', event.target.value)}
                />
                <FieldError id="full-name-error">{errors.fullName}</FieldError>
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="contact-email" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Email
                </label>
                <Input
                  id="contact-email"
                  type="email"
                  placeholder="email@example.com"
                  value={formData.email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby="email-error"
                  onChange={(event) => updateField('email', event.target.value)}
                />
                <FieldError id="email-error">{errors.email}</FieldError>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="contact-subject" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Tiêu đề
              </label>
              <Input
                id="contact-subject"
                placeholder="Cần hỗ trợ đơn kênh TikTok hoặc đơn Buff..."
                value={formData.subject}
                aria-invalid={Boolean(errors.subject)}
                aria-describedby="subject-error"
                onChange={(event) => updateField('subject', event.target.value)}
              />
              <FieldError id="subject-error">{errors.subject}</FieldError>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="contact-message" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Nội dung yêu cầu
              </label>
              <textarea
                id="contact-message"
                rows={5}
                placeholder="Mô tả chi tiết mã đơn hàng hoặc vấn đề bạn đang gặp phải..."
                value={formData.message}
                aria-invalid={Boolean(errors.message)}
                aria-describedby="message-error"
                onChange={(event) => updateField('message', event.target.value)}
                className="w-full resize-none rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
              />
              <FieldError id="message-error">{errors.message}</FieldError>
            </div>

            <Button type="submit" size="lg" variant="primary" className="mt-1 w-full sm:w-auto sm:self-start">
              Gửi tin nhắn
            </Button>
          </form>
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
          <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-[#F1F5F9] p-5">
            <h2 className="text-sm font-bold text-slate-900">Thời gian làm việc</h2>
            <p className="text-xs leading-relaxed text-slate-600">
              Hệ thống nạp ví và đặt hàng hoạt động 24/7. Chủ shop trực tuyến hỗ trợ bàn giao và giải quyết khiếu nại từ 8:00 đến 23:00 mỗi ngày.
            </p>
          </div>
        </aside>
      </div>
    </PageContainer>
  );
}
