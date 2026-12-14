import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { chungSucApi } from '../../common/apis/chungSucApi';
import { readApiError } from '../../common/libs/apiError';
import { BUFF_TYPE_LABELS } from '../../common/libs/chungSucRequest';
import { formatCurrency } from '../../common/libs/formatter';
import { loginPathFor } from '../../common/libs/returnTo';
import type { CampaignDto, PriceCalculationDto } from '../../common/models/chungSuc';
import { useAuthStore } from '../../common/stores/useAuthStore';
import { useDebounce } from '../../hooks/useDebounce';
import { Button } from '../Button/Button';
import { Input } from '../Input/Input';

const FIELD_LABEL = 'text-sm font-bold text-[#f1f5ff]';
const HELP_TEXT = 'text-xs text-[#9fb0d4]';

export interface BuffOrderFormProps {
  campaign: CampaignDto;
  onCreated: () => void;
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value) && URL.canParse(value);
}

// Parent render với key={campaign.id} để mỗi gói bắt đầu từ form trống.
export function BuffOrderForm({ campaign, onCreated }: BuffOrderFormProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [target, setTarget] = useState('');
  const [quantityText, setQuantityText] = useState(String(campaign.minQuantity));
  const [commentsText, setCommentsText] = useState('');
  const [price, setPrice] = useState<PriceCalculationDto | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const usesComments = campaign.inputType === 'COMMENTS';
  const comments = commentsText
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const quantity = usesComments ? comments.length : Number(quantityText);
  const quantityValid =
    Number.isInteger(quantity) &&
    quantity >= campaign.minQuantity &&
    quantity <= campaign.maxQuantity;
  const pricedQuantity = useDebounce(quantityValid ? quantity : 0, 300);
  const { productId, seasonId } = campaign;

  useEffect(() => {
    if (!isAuthenticated || !pricedQuantity) return;
    let cancelled = false;
    chungSucApi
      .calculatePrice({ productId, quantity: pricedQuantity, seasonId: seasonId ?? undefined })
      .then((result) => !cancelled && setPrice(result))
      .catch(() => !cancelled && setPrice(null));
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, pricedQuantity, productId, seasonId]);

  const edit = (apply: () => void) => {
    apply();
    setError('');
    setSubmitted(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const targetAccount = target.trim();
    if (!isHttpUrl(targetAccount)) {
      setError('Nhập đường dẫn công khai bắt đầu bằng http:// hoặc https://.');
      return;
    }
    if (!quantityValid) {
      setError(
        `Số lượng phải từ ${campaign.minQuantity.toLocaleString('vi-VN')} đến ${campaign.maxQuantity.toLocaleString('vi-VN')}.`,
      );
      return;
    }
    if (!isAuthenticated) {
      navigate(loginPathFor(`${location.pathname}${location.search}`));
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await chungSucApi.createRequest(
        campaign.id,
        usesComments
          ? { targetAccount, comments }
          : { targetAccount, requestedQuantity: quantity },
      );
      setTarget('');
      setCommentsText('');
      setSubmitted(true);
      onCreated();
    } catch (reason) {
      setError(readApiError(reason, 'Không thể gửi yêu cầu.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="buff-target" className={FIELD_LABEL}>
          Đường dẫn bài viết hoặc kênh
        </label>
        <Input
          id="buff-target"
          type="url"
          value={target}
          maxLength={200}
          placeholder="https://..."
          onChange={(event) => edit(() => setTarget(event.target.value))}
        />
        <p className={HELP_TEXT}>Tài khoản và bài viết phải đang ở chế độ công khai.</p>
      </div>

      {usesComments ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="buff-comments" className={FIELD_LABEL}>
            Nội dung bình luận
          </label>
          <textarea
            id="buff-comments"
            rows={6}
            value={commentsText}
            onChange={(event) => edit(() => setCommentsText(event.target.value))}
            className="w-full rounded-xl border border-sky-300/20 bg-[#060b18]/80 p-4 text-sm text-[#f1f5ff] outline-none placeholder:text-[#7c8eb5] focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
          />
          <p className={HELP_TEXT}>
            Mỗi dòng là một bình luận. Đã nhập {comments.length}, cần từ{' '}
            {campaign.minQuantity.toLocaleString('vi-VN')} đến{' '}
            {campaign.maxQuantity.toLocaleString('vi-VN')}.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <label htmlFor="buff-quantity" className={FIELD_LABEL}>
            Số lượng cần tăng
          </label>
          <Input
            id="buff-quantity"
            type="number"
            min={campaign.minQuantity}
            max={campaign.maxQuantity}
            value={quantityText}
            onChange={(event) => edit(() => setQuantityText(event.target.value))}
          />
          <p className={HELP_TEXT}>
            Từ {campaign.minQuantity.toLocaleString('vi-VN')} đến{' '}
            {campaign.maxQuantity.toLocaleString('vi-VN')}{' '}
            {BUFF_TYPE_LABELS[campaign.buffType].toLowerCase()}.
          </p>
        </div>
      )}

      {price && quantityValid && (
        <dl className="flex flex-col gap-2 border-t border-sky-300/15 pt-4 text-sm">
          <div className="flex justify-between text-[#b4c2e0]">
            <dt>Đơn giá</dt>
            <dd className="font-mono tabular-nums">{formatCurrency(price.finalPrice)}</dd>
          </div>
          <div className="flex justify-between font-bold text-[#f1f5ff]">
            <dt>Tạm tính</dt>
            <dd className="font-mono tabular-nums text-sky-300">
              {formatCurrency(Number(price.finalPrice) * quantity)}
            </dd>
          </div>
        </dl>
      )}

      {error && (
        <p role="alert" className="text-sm font-semibold text-rose-300">
          {error}
        </p>
      )}
      {submitted && (
        <p
          role="status"
          className="rounded-xl border border-sky-400/35 bg-sky-950/50 p-4 text-sm text-sky-100"
        >
          Đã nhận yêu cầu. Yêu cầu đang chờ xử lý và chưa trừ ví.
        </p>
      )}

      <Button type="submit" size="lg" disabled={submitting} className="self-start">
        {submitting ? 'Đang gửi...' : isAuthenticated ? 'Gửi yêu cầu' : 'Đăng nhập để gửi yêu cầu'}
      </Button>
    </form>
  );
}
