import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShoppingCart } from '@phosphor-icons/react';
import { useCartStore } from '../common/stores/useCartStore';
import { Button } from '../components/Button/Button';
import { Chip } from '../components/Chip/Chip';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { CartLineItem } from '../components/CartLineItem/CartLineItem';
import { OrderSummary } from '../components/OrderSummary/OrderSummary';
import { APP_CONSTANTS } from '../common/const/app';

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, clearCart, getTotalPrice, getTotalItems } = useCartStore();
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [email, setEmail] = useState('');

  const subtotal = getTotalPrice();
  const discountAmount = (subtotal * discountPercent) / 100;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = () => {
    setCouponError('');
    setCouponSuccess('');
    if (!couponCode.trim()) {
      setCouponError('Vui lòng nhập mã giảm giá');
      return;
    }
    if (couponCode.trim().toUpperCase() === 'MMOAI10') {
      setDiscountPercent(10);
      setCouponSuccess('Áp dụng mã giảm giá 10% thành công!');
      return;
    }
    setDiscountPercent(0);
    setCouponError('Mã giảm giá không hợp lệ hoặc đã hết hạn');
  };

  const handleCheckout = () => {
    if (!email.trim() || !email.includes('@')) {
      alert('Vui lòng nhập email hợp lệ để nhận thông tin tài khoản!');
      return;
    }
    alert(`Thanh toán đơn hàng thành công! Thông tin tài khoản đã được gửi tới ${email}.`);
    clearCart();
  };

  return (
    <PageContainer className="flex flex-col gap-8">
      <header className="flex flex-col items-start gap-2.5">
        <Chip status="online">Quản lý đơn hàng</Chip>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-4xl">
          Giỏ hàng của bạn ({getTotalItems()})
        </h1>
      </header>

      {items.length > 0 ? (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <section className="flex flex-col gap-4 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-sky-300/15 pb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                Danh sách kênh đã chọn ({items.length})
              </span>
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-[#9fb0d4] transition-colors hover:text-rose-300 cursor-pointer"
              >
                Xóa tất cả
              </button>
            </div>

            {items.map(({ product, quantity }) => (
              <CartLineItem
                key={product.id}
                product={product}
                quantity={quantity}
                onQuantityChange={(nextQuantity) => updateQuantity(product.id, nextQuantity)}
                onRemove={() => removeFromCart(product.id)}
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
            discountPercent={discountPercent}
            discountAmount={discountAmount}
            finalTotal={finalTotal}
            couponCode={couponCode}
            couponError={couponError}
            couponSuccess={couponSuccess}
            email={email}
            onCouponCodeChange={setCouponCode}
            onApplyCoupon={handleApplyCoupon}
            onEmailChange={setEmail}
            onCheckout={handleCheckout}
          />
        </div>
      ) : (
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
      )}
    </PageContainer>
  );
}
