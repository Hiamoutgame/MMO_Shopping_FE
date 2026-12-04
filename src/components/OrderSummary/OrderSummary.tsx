import { Button } from '../Button/Button';
import { Input } from '../Input/Input';
import { formatCurrency } from '../../common/libs/formatter';

export interface OrderSummaryProps {
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  finalTotal: number;
  couponCode: string;
  couponError: string;
  couponSuccess: string;
  email: string;
  onCouponCodeChange: (value: string) => void;
  onApplyCoupon: () => void;
  onEmailChange: (value: string) => void;
  onCheckout: () => void;
}

export function OrderSummary({
  subtotal,
  discountPercent,
  discountAmount,
  finalTotal,
  couponCode,
  couponError,
  couponSuccess,
  email,
  onCouponCodeChange,
  onApplyCoupon,
  onEmailChange,
  onCheckout,
}: OrderSummaryProps) {
  return (
    <aside className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:sticky lg:top-24 lg:col-span-5 lg:p-6">
      <h2 className="border-b border-slate-200 pb-3 text-xl font-extrabold text-slate-900">
        Tóm tắt đơn hàng
      </h2>

      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-600">Tạm tính</span>
        <span className="font-mono text-base font-bold text-slate-900">{formatCurrency(subtotal)}</span>
      </div>

      <div className="flex flex-col gap-2 border-t border-slate-100 pt-3">
        <label htmlFor="coupon-code" className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Mã giảm giá
        </label>
        <div className="flex gap-2">
          <Input
            id="coupon-code"
            placeholder="Nhập mã ưu đãi..."
            value={couponCode}
            onChange={(event) => onCouponCodeChange(event.target.value)}
          />
          <Button type="button" variant="secondary" onClick={onApplyCoupon} className="shrink-0">
            Áp dụng
          </Button>
        </div>
        {couponError && <span className="text-xs font-medium text-rose-600" role="alert">{couponError}</span>}
        {couponSuccess && <span className="text-xs font-medium text-emerald-700" role="status">{couponSuccess}</span>}
      </div>

      {discountPercent > 0 && (
        <div className="flex items-center justify-between text-sm font-semibold text-emerald-700">
          <span>Giảm giá ({discountPercent}%)</span>
          <span className="font-mono font-bold">-{formatCurrency(discountAmount)}</span>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-slate-200 pt-4">
        <span className="text-base font-bold text-slate-900">Tổng thanh toán</span>
        <span className="font-mono text-xl font-extrabold text-emerald-700 sm:text-2xl">
          {formatCurrency(finalTotal)}
        </span>
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <label htmlFor="checkout-email" className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Email nhận thông tin tài khoản
        </label>
        <Input
          id="checkout-email"
          type="email"
          placeholder="nhapemailcuaban@gmail.com"
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
        />
      </div>

      <Button type="button" size="lg" variant="primary" onClick={onCheckout} className="mt-1 w-full">
        Thanh toán ngay
      </Button>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>Số dư ví</span>
        <span>Bàn giao nhanh chóng</span>
      </div>
    </aside>
  );
}
