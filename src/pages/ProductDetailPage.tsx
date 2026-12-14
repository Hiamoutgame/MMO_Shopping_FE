import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Broadcast,
  CheckCircle,
  Headset,
  Lightning,
  Minus,
  Plus,
  ShieldCheck,
} from '@phosphor-icons/react';
import { catalogApi } from '../common/apis/catalogApi';
import { shoppingApi } from '../common/apis/shoppingApi';
import { mapProductDto } from '../common/mapping/catalog';
import type { Product, ProductVariant } from '../common/models/product';
import { formatCurrency } from '../common/libs/formatter';
import { useAuthStore } from '../common/stores/useAuthStore';
import { Button } from '../components/Button/Button';
import { Chip } from '../components/Chip/Chip';
import { InfoCard } from '../components/InfoCard/InfoCard';
import { useCartStore } from '../common/stores/useCartStore';
import { APP_CONSTANTS } from '../common/const/app';
import { getProductStatusLabel } from '../common/libs/productCatalog';
import { cn } from '../common/libs/cn';

const SESSION_ID_KEY = 'mmo_anonymous_session_id';

function getAnonymousSessionId(): string {
  let sessionId = window.sessionStorage.getItem(SESSION_ID_KEY);
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    window.sessionStorage.setItem(SESSION_ID_KEY, sessionId);
  }
  return sessionId;
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'policy'>('desc');

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const addToCart = useCartStore((state) => state.addToCart);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const viewRecordedRef = useRef(false);
  const forceNextFetchRef = useRef(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const force = forceNextFetchRef.current;
    forceNextFetchRef.current = false;
    (async () => {
      try {
        const result = await catalogApi.getProduct(id, force ? { force: true } : undefined);
        if (cancelled) return;
        const mapped = mapProductDto(result.product);
        setProduct(mapped);
        setSelectedVariantId(mapped.variants?.[0]?.id ?? null);
        setNotFound(false);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        const apiError = err as { status?: number | null };
        if (apiError.status === 404) {
          setNotFound(true);
        } else {
          setError(err instanceof Error ? err.message : 'Không thể tải thông tin kênh.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  useEffect(() => {
    if (!id || !product || viewRecordedRef.current) return;
    viewRecordedRef.current = true;

    const payload: { productId: string; sessionId?: string } = { productId: id };
    if (!isAuthenticated) {
      payload.sessionId = getAnonymousSessionId();
    }

    shoppingApi.recordProductView(payload).catch(() => {
      // View tracking failure không chặn việc xem chi tiết.
    });
  }, [id, product, isAuthenticated]);

  const productVariants = useMemo<ProductVariant[]>(
    () => product?.variants ?? [],
    [product]
  );

  const selectedVariant = useMemo(
    () => productVariants.find((variant) => variant.id === selectedVariantId) ?? null,
    [productVariants, selectedVariantId]
  );

  const displayPrice = selectedVariant?.price ?? product?.price ?? '0';

  const handleVariantChange = (variantId: string) => {
    setSelectedVariantId(variantId);
    setQuantity(1);
  };

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    if (!product) return;
    addToCart(product, quantity);
    navigate(APP_CONSTANTS.ROUTES.CART);
  };

  const handleRetry = () => {
    forceNextFetchRef.current = true;
    setLoading(true);
    setError(null);
    setNotFound(false);
    setReloadKey((key) => key + 1);
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="aspect-[4/3] animate-pulse rounded-2xl bg-white/10 lg:col-span-5" />
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="h-6 w-28 animate-pulse rounded-full bg-white/10" />
            <div className="h-10 w-3/4 animate-pulse rounded-xl bg-white/10" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto flex min-h-[420px] w-full max-w-7xl flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1 className="text-2xl font-extrabold text-[#f1f5ff]">Không tìm thấy kênh</h1>
        <p className="text-sm text-[#b4c2e0]">Tài khoản này không tồn tại hoặc đã được bán.</p>
        <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
          <Button type="button" variant="primary" size="md">
            Quay lại sàn kênh
          </Button>
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto flex min-h-[420px] w-full max-w-7xl flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1 className="text-2xl font-extrabold text-[#f1f5ff]">Không thể tải thông tin kênh</h1>
        <p className="text-sm text-[#b4c2e0]">{error}</p>
        <Button type="button" variant="primary" size="md" onClick={handleRetry}>
          Thử lại
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-[#7c8eb5]">
        <Link
          to={APP_CONSTANTS.ROUTES.PRODUCTS}
          className="inline-flex items-center gap-1.5 font-semibold text-[#b4c2e0] transition-colors hover:text-sky-300"
        >
          <ArrowLeft size={16} weight="bold" />
          <span>Quay lại sàn kênh</span>
        </Link>
        <span>/</span>
        <span className="truncate font-semibold text-[#f1f5ff]">{product.name}</span>
      </div>

      {/* Main Detail Section */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Column: Account Screenshot & Highlights */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="galaxy-glass overflow-hidden rounded-2xl">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-[#070d1f] text-[#7c8eb5]">
                <Broadcast size={40} weight="duotone" />
                <span className="text-sm font-medium">Chưa có ảnh kênh</span>
              </div>
            )}
          </div>

          <div className="galaxy-glass rounded-2xl p-5">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
              Thông tin bàn giao
            </h4>
            <ul className="flex flex-col gap-2.5 text-sm text-[#d8e3ff]">
              <li className="flex items-center gap-2">
                <CheckCircle size={18} weight="fill" className="shrink-0 text-sky-300" />
                <span>Bàn giao đầy đủ thông tin đăng nhập sau thanh toán</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle size={18} weight="fill" className="shrink-0 text-sky-300" />
                <span>Ảnh chụp thực tế từ chủ shop cho từng tài khoản</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle size={18} weight="fill" className="shrink-0 text-sky-300" />
                <span>Hỗ trợ đổi thông tin bảo mật ngay khi nhận kênh</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Right Column: Title, Variants, Price & Actions */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-sky-300/20 bg-sky-400/10 px-3 py-1 text-xs font-bold text-[#c7d7f9]">
                {product.category || 'TikTok'}
              </span>
              <Chip status={product.status}>{getProductStatusLabel(product)}</Chip>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl lg:text-4xl">
              {product.name}
            </h1>

            <p className="text-sm leading-relaxed text-[#b4c2e0] sm:text-base">
              {product.description}
            </p>
          </div>

          {productVariants.length > 1 && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#f1f5ff]">Chọn phân loại</span>
                <span className="text-xs text-[#9fb0d4]">{productVariants.length} lựa chọn</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {productVariants.map((variant) => {
                  const isSelected = variant.id === selectedVariantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleVariantChange(variant.id)}
                      className={cn(
                        'flex flex-col items-start justify-center rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer',
                        isSelected
                          ? 'border-sky-400 bg-sky-400/15'
                          : 'border-sky-300/20 bg-[#0b1328]/70 hover:border-sky-300/40'
                      )}
                    >
                      <span className="text-sm font-bold text-[#f1f5ff]">
                        {variant.name || product.name}
                      </span>
                      <span className="mt-1 font-mono text-xs font-semibold tabular-nums text-sky-300">
                        {formatCurrency(variant.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Price Box */}
          <div className="galaxy-glass flex items-center justify-between rounded-2xl p-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                Giá bán niêm yết
              </div>
              <div className="mt-1 font-mono text-3xl font-extrabold tabular-nums text-sky-300">
                {formatCurrency(displayPrice)}
              </div>
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-[#b4c2e0]">Số lượng:</span>
              <div className="flex items-center rounded-full border border-sky-300/20 bg-[#0b1328]/80 p-1">
                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#d8e3ff] hover:bg-white/10 cursor-pointer"
                >
                  <Minus size={14} weight="bold" />
                </button>
                <span className="w-10 text-center font-mono text-sm font-bold tabular-nums text-[#f1f5ff]">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#d8e3ff] hover:bg-white/10 cursor-pointer"
                >
                  <Plus size={14} weight="bold" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Button size="lg" variant="secondary" onClick={handleAddToCart}>
                Thêm vào giỏ
              </Button>
              <Button size="lg" variant="primary" onClick={handleBuyNow}>
                Mua ngay
              </Button>
            </div>
          </div>

          {/* Service Commitments */}
          <div className="grid grid-cols-1 gap-3 border-t border-sky-300/15 pt-5 md:grid-cols-3">
            <InfoCard
              label="Bảo hành"
              title="Rõ ràng"
              desc="Theo chính sách shop"
              icon={<ShieldCheck size={20} weight="duotone" />}
            />
            <InfoCard
              label="Thanh toán"
              title="Ví tài khoản"
              desc="Cộng tiền tự động"
              icon={<Lightning size={20} weight="duotone" />}
            />
            <InfoCard
              label="Hỗ trợ"
              title="Trực tiếp"
              desc="Từ chủ shop"
              icon={<Headset size={20} weight="duotone" />}
            />
          </div>
        </div>
      </div>

      {/* Description & Policy Tabs */}
      <div className="flex flex-col gap-5 border-t border-sky-300/15 pt-8">
        <div className="flex gap-6 border-b border-sky-300/15">
          <button
            type="button"
            onClick={() => setActiveTab('desc')}
            className={cn(
              'pb-3 text-sm font-bold transition-colors cursor-pointer sm:text-base',
              activeTab === 'desc'
                ? 'border-b-2 border-sky-400 text-sky-300'
                : 'text-[#9fb0d4] hover:text-white'
            )}
          >
            Mô tả &amp; Quy trình nhận kênh
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('policy')}
            className={cn(
              'pb-3 text-sm font-bold transition-colors cursor-pointer sm:text-base',
              activeTab === 'policy'
                ? 'border-b-2 border-sky-400 text-sky-300'
                : 'text-[#9fb0d4] hover:text-white'
            )}
          >
            Chính sách bảo hành
          </button>
        </div>

        <div className="galaxy-glass rounded-2xl p-6 text-sm leading-relaxed text-[#b4c2e0] sm:p-8">
          {activeTab === 'desc' ? (
            <div className="flex flex-col gap-4">
              <h3 className="text-base font-bold text-[#f1f5ff]">Chi tiết tài khoản {product.name}</h3>
              <p>{product.description}</p>
              <h4 className="font-bold text-[#f1f5ff]">Quy trình nhận tài khoản:</h4>
              <ol className="list-inside list-decimal space-y-1.5">
                <li>Nạp số dư ví qua mã QR hoặc thanh toán trực tiếp đơn hàng.</li>
                <li>Hệ thống xác nhận đơn và cấp thông tin đăng nhập kèm hướng dẫn đổi bảo mật.</li>
                <li>Kiểm tra lại thông số kênh và liên hệ chủ shop nếu cần hỗ trợ thêm.</li>
              </ol>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <h3 className="text-base font-bold text-[#f1f5ff]">Cam kết bảo hành</h3>
              <p>
                Mỗi tài khoản TikTok bán ra đều được chủ shop kiểm tra trước khi đăng lên sàn.
              </p>
              <ul className="list-inside list-disc space-y-1.5">
                <li>Hỗ trợ xử lý sự cố đăng nhập ban đầu ngay khi bàn giao.</li>
                <li>Áp dụng đầy đủ điều khoản bảo hành và đổi trả công khai tại trang Chính sách.</li>
              </ul>
            </div>
          )}
        </div>
      </div>

      {product.variants && product.variants.length > 1 && (
        <div className="flex flex-col gap-4 pt-2">
          <h2 className="text-xl font-extrabold text-[#f1f5ff]">Các phân loại khác</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {product.variants.slice(0, 3).map((variant) => (
              <VariantCard key={variant.id} variant={variant} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function VariantCard({ variant }: { variant: ProductVariant }) {
  return (
    <div className="galaxy-glass flex flex-col gap-1.5 rounded-2xl p-5">
      <span className="text-sm font-bold text-[#f1f5ff]">{variant.name}</span>
      <span className="font-mono text-lg font-extrabold tabular-nums text-sky-300">
        {formatCurrency(variant.price)}
      </span>
      <span className="text-xs text-[#9fb0d4]">
        {variant.availableQuantity > 0 ? `Còn ${variant.availableQuantity}` : 'Hết hàng'}
      </span>
    </div>
  );
}
