import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle,
  Heart,
  Info,
  Lightning,
  SealCheck,
  ShoppingCart,
  Users,
  Wallet,
} from '@phosphor-icons/react';
import { catalogApi } from '../common/apis/catalogApi';
import { shoppingApi } from '../common/apis/shoppingApi';
import { walletApi } from '../common/apis/walletApi';
import { mapProductDto } from '../common/mapping/catalog';
import type { Product } from '../common/models/product';
import {
  compareDecimalStrings,
  formatCompactNumber,
  formatCurrency,
} from '../common/libs/formatter';
import { readApiError } from '../common/libs/apiError';
import { loginPathFor } from '../common/libs/returnTo';
import { useAuthStore } from '../common/stores/useAuthStore';
import { useFavoritesStore } from '../common/stores/useFavoritesStore';
import { useAddToCart } from '../hooks/useAddToCart';
import { APP_CONSTANTS } from '../common/const/app';
import { cn } from '../common/libs/cn';
import { getAvailabilityBadgeLabel } from '../common/libs/productCatalog';
import { AccountBadge } from '../components/AccountBadge/AccountBadge';
import { Button } from '../components/Button/Button';
import { CartNotice } from '../components/CartNotice/CartNotice';
import { ProductGallery } from '../components/ProductGallery/ProductGallery';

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

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [walletBalance, setWalletBalance] = useState<string | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);

  const { addToCart, pending: adding, notice } = useAddToCart();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const favoriteIds = useFavoritesStore((state) => state.favoriteIds);
  const pendingFavoriteIds = useFavoritesStore((state) => state.pendingIds);
  const ensureFavoritesLoaded = useFavoritesStore((state) => state.ensureLoaded);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);

  const viewRecordedRef = useRef(false);
  const forceNextFetchRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      void ensureFavoritesLoaded();
    }
  }, [isAuthenticated, ensureFavoritesLoaded]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await walletApi.getWallet();
        if (!cancelled) {
          setWalletBalance(res.wallet.balance);
        }
      } catch {
        if (!cancelled) {
          setWalletBalance(null);
        }
      } finally {
        if (!cancelled) {
          setWalletLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const force = forceNextFetchRef.current;
    forceNextFetchRef.current = false;
    (async () => {
      try {
        const result = await catalogApi.getProduct(id, force ? { force: true } : undefined);
        if (cancelled) return;
        setProduct(mapProductDto(result.product));
        setNotFound(false);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        const apiError = err as { status?: number | null };
        if (apiError.status === 404) {
          setNotFound(true);
        } else {
          setError(readApiError(err, 'Không thể tải thông tin kênh.'));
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

  const isFavorite = Boolean(id && isAuthenticated && favoriteIds.includes(id));
  const favoritePending = Boolean(id && pendingFavoriteIds.includes(id));

  const handleToggleFavorite = async () => {
    if (!id) return;
    if (!isAuthenticated) {
      navigate(loginPathFor(`/products/${id}`));
      return;
    }
    setFavoriteError(null);
    try {
      await toggleFavorite(id);
    } catch (err) {
      setFavoriteError(readApiError(err, 'Không thể cập nhật trạng thái yêu thích.'));
    }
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
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 lg:flex-row">
          <div className="aspect-[4/5] w-full animate-pulse rounded-2xl bg-white/10 lg:w-[44%]" />
          <div className="flex flex-1 flex-col gap-4">
            <div className="h-6 w-48 animate-pulse rounded-full bg-white/10" />
            <div className="h-10 w-3/4 animate-pulse rounded-xl bg-white/10" />
            <div className="h-24 w-full animate-pulse rounded-2xl bg-white/10" />
            <div className="h-52 w-full animate-pulse rounded-2xl bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="mx-auto flex min-h-[420px] w-full max-w-6xl flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1 className="text-2xl font-extrabold text-[#f1f5ff]">Không tìm thấy kênh</h1>
        <p className="text-sm text-[#b4c2e0]">Tài khoản này không tồn tại hoặc đã được bán.</p>
        <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
          <Button type="button" variant="primary" size="md">
            Quay lại danh sách kênh
          </Button>
        </Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto flex min-h-[420px] w-full max-w-6xl flex-col items-center justify-center gap-4 px-4 py-12 text-center">
        <h1 className="text-2xl font-extrabold text-[#f1f5ff]">Không thể tải thông tin kênh</h1>
        <p className="text-sm text-[#b4c2e0]">{error}</p>
        <Button type="button" variant="primary" size="md" onClick={handleRetry}>
          Thử lại
        </Button>
      </div>
    );
  }

  const sellableVariant =
    (product.variants ?? []).find((variant) => variant.availableQuantity > 0) ??
    product.variants?.[0] ??
    null;

  const availability =
    product.availabilityStatus ??
    (product.status === 'online' ? 'AVAILABLE' : product.status === 'offline' ? 'RESERVED' : 'SOLD');
  const isAvailable =
    availability === 'AVAILABLE' &&
    product.status === 'online' &&
    (product.totalAvailable ?? sellableVariant?.availableQuantity ?? 0) > 0;

  const displayPrice = product.price || sellableVariant?.price || '0';
  const hasInsufficientBalance =
    isAuthenticated &&
    !walletLoading &&
    walletBalance !== null &&
    compareDecimalStrings(walletBalance, displayPrice) < 0;

  const handlePurchaseNow = async () => {
    if (!isAvailable || adding) return;
    if (!isAuthenticated) {
      navigate(loginPathFor(`/products/${product.id}`));
      return;
    }
    if (hasInsufficientBalance) {
      navigate(APP_CONSTANTS.ROUTES.WALLET);
      return;
    }
    if (!sellableVariant) return;
    const ok = await addToCart(sellableVariant.id, 1, product.name);
    if (ok) {
      navigate(APP_CONSTANTS.ROUTES.CART);
    }
  };

  const handleAddToCart = async () => {
    if (!isAvailable || adding || !sellableVariant) return;
    if (!isAuthenticated) {
      navigate(loginPathFor(`/products/${product.id}`));
      return;
    }
    await addToCart(sellableVariant.id, 1, product.name);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-[#7c8eb5]">
        <Link
          to={APP_CONSTANTS.ROUTES.PRODUCTS}
          className="inline-flex items-center gap-1.5 font-semibold text-[#b4c2e0] transition-colors hover:text-amber-300"
        >
          <ArrowLeft size={16} weight="bold" />
          <span>Danh sách kênh</span>
        </Link>
        <span>/</span>
        <span className="truncate font-semibold text-[#f1f5ff]">{product.name}</span>
      </div>

      {/* Two-Column Flex Layout (stacks vertically on mobile) */}
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
        {/* Left Column: Main Preview Image & Horizontal Thumbnail Gallery */}
        <div className="w-full shrink-0 lg:w-[44%] xl:w-[42%]">
          <ProductGallery
            key={product.id}
            urls={product.imageUrls ?? []}
            name={product.name}
          />
        </div>

        {/* Right Column: Badges, Account Info, Stats, Pricing, Wallet & Purchase Actions */}
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          {/* Badges Row */}
          <div className="flex flex-wrap items-center gap-2">
            <AccountBadge
              variant="availability"
              availability={availability}
              label={getAvailabilityBadgeLabel(availability)}
              size="md"
            />
            <AccountBadge
              variant="category"
              label={product.category || 'TikTok'}
              size="md"
            />
            {(product.tags ?? []).map((tag) => (
              <AccountBadge
                key={tag}
                variant="capability"
                label={tag}
                size="md"
              />
            ))}
          </div>

          {/* Product Title & Masked Username */}
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
                {product.name}
              </h1>

              <button
                type="button"
                disabled={favoritePending}
                aria-label={isFavorite ? 'Bỏ khỏi danh sách yêu thích' : 'Thêm vào danh sách yêu thích'}
                onClick={() => void handleToggleFavorite()}
                className={cn(
                  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:opacity-60',
                  isFavorite
                    ? 'border-rose-400/50 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                    : 'border-white/15 bg-[#0b1224]/80 text-[#b4c2e0] hover:border-rose-300/40 hover:text-rose-200'
                )}
              >
                <Heart size={18} weight={isFavorite ? 'fill' : 'regular'} />
              </button>
            </div>

            {product.maskedUsername && (
              <div className="flex items-center gap-1.5 text-sm font-medium text-[#9fb0d4]">
                <span className="font-mono">{product.maskedUsername}</span>
                {product.verifiedBadge && (
                  <SealCheck size={16} weight="fill" className="text-emerald-400" />
                )}
              </div>
            )}

            {product.description && (
              <p className="mt-1 text-sm leading-relaxed text-[#b4c2e0]">
                {product.description}
              </p>
            )}
          </div>

          {/* Account Statistics Card */}
          <div className="galaxy-glass flex flex-col divide-y divide-white/10 rounded-2xl border border-white/10 sm:flex-row sm:divide-x sm:divide-y-0">
            <div className="flex flex-1 flex-col gap-1 px-5 py-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9fb0d4]">
                <Users size={14} weight="bold" />
                Follower
              </span>
              <span className="font-mono text-2xl font-extrabold tabular-nums text-[#f1f5ff]">
                {formatCompactNumber(product.followerCount ?? 0)}
              </span>
            </div>

            <div className="flex flex-1 flex-col gap-1 px-5 py-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#9fb0d4]">
                <Heart size={14} weight="regular" />
                Lượt thích
              </span>
              <span className="font-mono text-2xl font-extrabold tabular-nums text-[#f1f5ff]">
                {formatCompactNumber(product.likeCount ?? 0)}
              </span>
            </div>
          </div>

          {/* Pricing, Wallet Balance & Purchase Actions Card */}
          <div className="galaxy-glass flex flex-col gap-4 rounded-2xl border border-white/10 p-5 sm:p-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#9fb0d4]">Giá bán</div>
                <div className="mt-1 font-mono text-2xl font-extrabold tabular-nums text-[#f1f5ff] sm:text-3xl">
                  {formatCurrency(displayPrice)}
                </div>
              </div>

              <div className="text-right">
                <div className="text-xs font-semibold text-[#9fb0d4]">Số dư</div>
                <div className="mt-1 font-mono text-base font-bold tabular-nums text-[#d8e3ff]">
                  {!isAuthenticated
                    ? '0₫'
                    : walletLoading
                      ? 'Đang tải...'
                      : formatCurrency(walletBalance ?? '0')}
                </div>
              </div>
            </div>

            <CartNotice notice={notice} />
            {favoriteError && (
              <div
                className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                role="alert"
              >
                {favoriteError}
              </div>
            )}

            {/* Purchase Behavior */}
            {!isAvailable ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200">
                  <Info size={16} weight="bold" className="shrink-0" />
                  <span>
                    {availability === 'RESERVED'
                      ? 'Tài khoản này đang được khách hàng khác giữ chỗ.'
                      : 'Tài khoản này đã được bán.'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled
                  className="inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-full bg-white/10 px-6 text-sm font-bold text-[#7c8eb5]"
                >
                  {availability === 'RESERVED' ? 'Đang giữ' : 'Đã bán'}
                </button>
              </div>
            ) : hasInsufficientBalance ? (
              <div className="flex flex-col gap-3">
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-50/10 px-4 py-3 text-xs font-semibold text-amber-200"
                >
                  <Info size={16} weight="bold" className="shrink-0 text-amber-300" />
                  <span>Số dư không đủ. Vui lòng nạp thêm.</span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(APP_CONSTANTS.ROUTES.WALLET)}
                  className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#eeb738] px-6 text-sm font-bold text-[#111827] shadow-[0_8px_22px_rgba(238,183,56,0.28)] transition-[transform,filter] hover:brightness-110 active:scale-[0.98]"
                >
                  <Wallet size={18} weight="bold" />
                  <span>Nạp tiền ngay</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={adding}
                  onClick={() => void handlePurchaseNow()}
                  className="inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#eeb738] px-6 text-sm font-bold text-[#111827] shadow-[0_8px_22px_rgba(238,183,56,0.28)] transition-[transform,filter] hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]"
                >
                  <Lightning size={18} weight="fill" />
                  <span>{adding ? 'Đang xử lý...' : 'Mua ngay'}</span>
                </button>

                <button
                  type="button"
                  disabled={adding}
                  onClick={() => void handleAddToCart()}
                  className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold text-[#f1f5ff] transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <ShoppingCart size={18} weight="bold" />
                  <span>Thêm vào giỏ</span>
                </button>
              </div>
            )}

            {/* Delivery & Support Guarantees */}
            <ul className="flex flex-col gap-2 border-t border-white/10 pt-3 text-xs text-[#b4c2e0]">
              <li className="flex items-center gap-2">
                <CheckCircle size={16} weight="regular" className="shrink-0 text-emerald-400" />
                <span>Bàn giao thông tin sau thanh toán</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle size={16} weight="regular" className="shrink-0 text-emerald-400" />
                <span>Hỗ trợ và bảo hành trực tiếp từ chủ shop</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
