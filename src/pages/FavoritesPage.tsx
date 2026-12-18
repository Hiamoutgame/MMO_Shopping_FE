import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Broadcast, Heart, Trash, WarningCircle } from '@phosphor-icons/react';
import { catalogApi } from '../common/apis/catalogApi';
import { favoriteApi, type FavoriteItemDto } from '../common/apis/favoriteApi';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { formatCurrency } from '../common/libs/formatter';
import type { ProductListItemDto } from '../common/models/catalog';
import { useFavoritesStore } from '../common/stores/useFavoritesStore';
import { Button } from '../components/Button/Button';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { PageContainer } from '../components/PageContainer/PageContainer';
import { Pagination } from '../components/Pagination/Pagination';

const PAGE_SIZE = 12;

interface ResolvedFavorite {
  productId: string;
  createdAt?: string;
  product: ProductListItemDto | null;
  available: boolean;
}

export default function FavoritesPage() {
  const [items, setItems] = useState<ResolvedFavorite[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<string[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  const removeLocal = useFavoritesStore((state) => state.removeLocal);

  useEffect(() => {
    let cancelled = false;

    favoriteApi
      .list({ page, pageSize: PAGE_SIZE })
      .then(async (res) => {
        if (cancelled) return;
        setTotalPages(res.totalPages);

        const resolved = await Promise.all(
          res.items.map(async (fav: FavoriteItemDto): Promise<ResolvedFavorite> => {
            const productId = fav.productId || fav.product?.id || '';
            if (!productId) {
              return { productId: '', createdAt: fav.createdAt, product: null, available: false };
            }
            try {
              const detail = await catalogApi.getProduct(productId, { force: true });
              const prod = detail.product ?? null;
              const rawStatus = (prod as (ProductListItemDto & { status?: string }) | null)?.status;
              const isInactive = rawStatus !== undefined && rawStatus !== 'ACTIVE';
              return {
                productId,
                createdAt: fav.createdAt,
                product: prod && !isInactive ? prod : null,
                available: Boolean(prod) && !isInactive,
              };
            } catch {
              return {
                productId,
                createdAt: fav.createdAt,
                product: null,
                available: false,
              };
            }
          }),
        );

        if (!cancelled) {
          setItems(resolved.filter((entry) => entry.productId));
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(readApiError(err, 'Không thể tải danh sách sản phẩm yêu thích.'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [page, reloadKey]);

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleUnlike = async (productId: string) => {
    if (removingIds.includes(productId)) return;
    setRemovingIds((prev) => [...prev, productId]);
    setActionError(null);
    try {
      await favoriteApi.remove(productId);
      removeLocal(productId);
      const remaining = items.filter((item) => item.productId !== productId);
      setItems(remaining);
      if (remaining.length === 0 && page > 1) {
        setLoading(true);
        setPage((p) => p - 1);
      }
    } catch (err) {
      setActionError(readApiError(err, 'Không thể bỏ thích sản phẩm.'));
    } finally {
      setRemovingIds((prev) => prev.filter((id) => id !== productId));
    }
  };

  return (
    <PageContainer className="max-w-6xl">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#f1f5ff] sm:text-3xl">Sản phẩm đã thích</h1>
          <p className="mt-1 text-sm text-[#94a3b8]">
            Lưu lại các kênh TikTok và sản phẩm bạn đang quan tâm để xem nhanh bất cứ lúc nào.
          </p>
        </div>

        <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
          <Button variant="secondary" size="sm">
            Khám phá sàn kênh
          </Button>
        </Link>
      </div>

      {actionError && (
        <div
          className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          role="alert"
        >
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="galaxy-glass h-72 animate-pulse rounded-2xl p-4" />
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<WarningCircle size={28} weight="duotone" />}
          title="Không thể tải danh sách yêu thích"
          description={error}
          action={
            <Button variant="primary" onClick={handleRetry}>
              Thử lại
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart size={28} weight="duotone" />}
          title="Chưa có sản phẩm yêu thích"
          description="Nhấn vào biểu tượng trái tim trên sản phẩm bất kỳ để lưu vào danh sách này."
          action={
            <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
              <Button variant="primary">Xem sàn kênh TikTok</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((entry) => {
            const isRemoving = removingIds.includes(entry.productId);
            if (!entry.available || !entry.product) {
              return (
                <article
                  key={entry.productId}
                  className="galaxy-glass flex flex-col justify-between gap-4 rounded-2xl border border-amber-400/20 p-5"
                >
                  <div className="flex flex-col items-start gap-2">
                    <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-200">
                      Ngừng kinh doanh
                    </span>
                    <h2 className="text-base font-bold text-[#f1f5ff]">Sản phẩm không còn bán</h2>
                    <p className="text-xs leading-relaxed text-[#94a3b8]">
                      Sản phẩm này đã bị gỡ hoặc tạm ngừng kinh doanh trên hệ thống.
                    </p>
                  </div>

                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isRemoving}
                    onClick={() => void handleUnlike(entry.productId)}
                  >
                    <Trash size={15} />
                    {isRemoving ? 'Đang xóa...' : 'Bỏ thích'}
                  </Button>
                </article>
              );
            }

            const product = entry.product;
            const imageUrl = product.imageUrls?.[0];
            return (
              <article
                key={entry.productId}
                className="galaxy-glass flex flex-col justify-between overflow-hidden rounded-2xl"
              >
                <Link to={`${APP_CONSTANTS.ROUTES.PRODUCTS}?productId=${encodeURIComponent(product.id)}`} className="block overflow-hidden bg-[#070d1f]">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={product.name}
                      className="aspect-[4/3] w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-[#070d1f] text-[#7c8eb5]">
                      <Broadcast size={28} weight="duotone" />
                      <span className="text-xs font-medium">Chưa có ảnh</span>
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="truncate rounded-full border border-sky-300/20 bg-sky-400/10 px-2.5 py-0.5 font-semibold text-[#c7d7f9]">
                        {product.categories[0]?.name || 'Kênh TikTok'}
                      </span>
                      <span className="shrink-0 font-semibold text-[#94a3b8]">
                        Còn {product.totalAvailable}
                      </span>
                    </div>
                    <Link
                      to={`${APP_CONSTANTS.ROUTES.PRODUCTS}?productId=${encodeURIComponent(product.id)}`}
                      className="line-clamp-2 text-base font-bold text-[#f1f5ff] hover:text-sky-300"
                    >
                      {product.name}
                    </Link>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-sky-300/15 pt-3">
                    <div>
                      <div className="text-[11px] font-medium text-[#7c8eb5]">Giá từ</div>
                      <div className="font-mono text-sm font-bold tabular-nums text-sky-300">
                        {formatCurrency(product.minPrice ?? '0')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isRemoving}
                        aria-label="Bỏ thích"
                        onClick={() => void handleUnlike(product.id)}
                      >
                        <Heart size={15} weight="fill" className="text-rose-300" />
                        {isRemoving ? 'Đang xóa...' : 'Bỏ thích'}
                      </Button>
                      <Link to={`${APP_CONSTANTS.ROUTES.PRODUCTS}?productId=${encodeURIComponent(product.id)}`}>
                        <Button variant="primary" size="sm">
                          Xem
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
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
    </PageContainer>
  );
}
