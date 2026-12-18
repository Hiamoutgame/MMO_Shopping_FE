import { useRef, useState } from 'react';
import { generatePath, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, WarningCircle } from '@phosphor-icons/react';
import { qrCheckoutApi } from '../common/apis/qrCheckoutApi';
import { shoppingApi } from '../common/apis/shoppingApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import type { ApiError } from '../common/models/common';
import type { VoucherQuoteDto } from '../common/models/shopping';
import { selectCartCount, useCartStore } from '../common/stores/useCartStore';
import { useAuthStore } from '../common/stores/useAuthStore';
import { Button } from '../components/Button/Button';
import { CartLineItem } from '../components/CartLineItem/CartLineItem';
import { CheckoutMethodModal } from '../components/CheckoutMethodModal/CheckoutMethodModal';
import { Chip } from '../components/Chip/Chip';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { OrderSummary } from '../components/OrderSummary/OrderSummary';
import { PageContainer } from '../components/PageContainer/PageContainer';
import type { OrderPaymentMethod } from '../components/PaymentMethodBadge/PaymentMethodBadge';

export default function CartPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const { cartId, items, status, syncWarning, clearSyncWarning, load, remove, clear } = useCartStore();
  const totalItems = useCartStore(selectCartCount);
  const [couponCode, setCouponCode] = useState('');
  const [voucher, setVoucher] = useState<VoucherQuoteDto | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [needsDeposit, setNeedsDeposit] = useState(false);
  const [busy, setBusy] = useState(false);

  const [showMethodModal, setShowMethodModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('WALLET');
  const [modalError, setModalError] = useState('');

  const idempotencyKeyRef = useRef<string | null>(null);

  const subtotal = items.reduce((total, item) => total + Number(item.price ?? 0), 0);
  const discountAmount = Number(voucher?.discountAmount ?? 0);
  const finalTotal = voucher ? Number(voucher.totalAmount) : subtotal;

  const invalidateQuote = () => {
    setVoucher(null);
    setCouponError('');
    setCheckoutError('');
    setModalError('');
    setNeedsDeposit(false);
    idempotencyKeyRef.current = null;
  };

  const changeCart = async (change: () => Promise<void>) => {
    setBusy(true);
    invalidateQuote();
    try {
      await change();
    } catch (error) {
      setCheckoutError(readApiError(error, 'Không thể cập nhật giỏ hàng.'));
      await load();
    } finally {
      setBusy(false);
    }
  };

  const handleApplyCoupon = async () => {
    const code = couponCode.trim();
    invalidateQuote();
    if (!code) {
      setCouponError('Vui lòng nhập mã giảm giá');
      return;
    }
    setBusy(true);
    try {
      const result = await shoppingApi.validateVoucher(code, cartId ?? undefined);
      setVoucher(result.voucher);
    } catch (error) {
      setCouponError(readApiError(error, 'Mã giảm giá không hợp lệ hoặc đã hết hạn'));
    } finally {
      setBusy(false);
    }
  };

  const handleOpenPaymentModal = () => {
    setCheckoutError('');
    setModalError('');
    setShowMethodModal(true);
  };

  const handleConfirmCheckout = async () => {
    setBusy(true);
    setModalError('');
    setCheckoutError('');
    setNeedsDeposit(false);
    idempotencyKeyRef.current ??= crypto.randomUUID();

    try {
      if (paymentMethod === 'QR') {
        const result = await qrCheckoutApi.createDirectOrder({
          cartId: cartId ?? undefined,
          email: user?.email ?? '',
          voucherCode: voucher?.code,
          idempotencyKey: idempotencyKeyRef.current,
        });
        idempotencyKeyRef.current = null;
        setShowMethodModal(false);
        navigate(generatePath(APP_CONSTANTS.ROUTES.ORDER_PAYMENT, { orderId: result.orderId }));
        return;
      }

      const { order } = await shoppingApi.checkout(
        voucher?.code,
        idempotencyKeyRef.current,
        cartId ?? undefined,
      );
      idempotencyKeyRef.current = null;
      setShowMethodModal(false);
      void load();
      navigate(generatePath(APP_CONSTANTS.ROUTES.ORDER_DETAIL, { orderId: order.id }));
    } catch (reason) {
      const error = reason as ApiError;
      if (error.status !== null && error.status < 500) idempotencyKeyRef.current = null;
      if (error.errorCode === 'INVENTORY_NOT_AVAILABLE') {
        void load();
      }
      setNeedsDeposit(error.errorCode === 'INSUFFICIENT_BALANCE');
      setModalError(
        error.errorCode === 'INSUFFICIENT_BALANCE'
          ? 'Số dư ví không đủ.'
          : readApiError(error, 'Không thể thanh toán.'),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageContainer className="flex flex-col gap-8">
      <header className="flex flex-col items-start gap-2.5">
        <Chip status="online">Quản lý đơn hàng</Chip>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-4xl">
          Giỏ hàng của bạn ({totalItems})
        </h1>
      </header>

      {syncWarning && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-100"
        >
          <span className="flex items-center gap-2">
            <WarningCircle size={18} weight="fill" className="shrink-0 text-amber-300" />
            <span>{syncWarning}</span>
          </span>
          <button
            type="button"
            onClick={clearSyncWarning}
            className="text-xs font-bold underline cursor-pointer"
          >
            Đóng
          </button>
        </div>
      )}

      {items.length > 0 ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <section className="flex flex-col gap-4 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-sky-300/15 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                Danh sách tài khoản đã chọn ({items.length})
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void changeCart(clear)}
                className="text-xs font-semibold text-[#9fb0d4] transition-colors hover:text-rose-300 cursor-pointer"
              >
                Xóa tất cả
              </button>
            </div>

            {items.map((item) => (
              <CartLineItem
                key={item.id}
                item={item}
                disabled={busy}
                onRemove={() => void changeCart(() => remove(item.id))}
              />
            ))}

            <Link to={APP_CONSTANTS.ROUTES.PRODUCTS} className="self-start">
              <Button type="button" variant="ghost" size="sm">
                <ArrowLeft size={14} weight="bold" />
                Tiếp tục chọn kênh
              </Button>
            </Link>
          </section>

          <OrderSummary
            subtotal={subtotal}
            discountAmount={discountAmount}
            finalTotal={finalTotal}
            couponCode={couponCode}
            couponError={couponError}
            couponSuccess={voucher ? `Đã áp dụng mã ${voucher.code}.` : ''}
            checkoutError={checkoutError}
            needsDeposit={needsDeposit}
            busy={busy}
            canCheckout={items.length > 0 && items.every((item) => item.isPurchasable)}
            onCouponCodeChange={(value) => {
              setCouponCode(value);
              invalidateQuote();
            }}
            onApplyCoupon={() => void handleApplyCoupon()}
            onCheckout={handleOpenPaymentModal}
          />
        </div>
      ) : status === 'error' ? (
        <EmptyState
          icon={<ShoppingCart size={26} weight="duotone" />}
          title="Không tải được giỏ hàng"
          description="Kiểm tra kết nối rồi thử lại."
          action={
            <Button type="button" size="lg" variant="primary" onClick={() => void load()}>
              Thử lại
            </Button>
          }
        />
      ) : status === 'ready' ? (
        <EmptyState
          icon={<ShoppingCart size={26} weight="duotone" />}
          title="Giỏ hàng của bạn đang trống"
          description="Chưa có tài khoản TikTok nào được thêm vào giỏ hàng. Hãy khám phá sàn kênh để chọn tài khoản phù hợp."
          action={
            <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
              <Button type="button" size="lg" variant="primary">
                Khám phá sàn kênh
              </Button>
            </Link>
          }
        />
      ) : (
        <p className="text-sm text-[#b4c2e0]">Đang tải giỏ hàng...</p>
      )}

      <CheckoutMethodModal
        open={showMethodModal}
        totalAmount={finalTotal}
        method={paymentMethod}
        busy={busy}
        error={modalError}
        onMethodChange={(nextMethod) => {
          setPaymentMethod(nextMethod);
          setModalError('');
          idempotencyKeyRef.current = null;
        }}
        onConfirm={() => void handleConfirmCheckout()}
        onClose={() => setShowMethodModal(false)}
      />
    </PageContainer>
  );
}
