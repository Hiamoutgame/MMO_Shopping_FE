import { useEffect, useMemo, useRef, useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import { Storefront } from '@phosphor-icons/react';
import { catalogApi } from '../common/apis/catalogApi';
import { mapProductDto } from '../common/mapping/catalog';
import type { CategoryDto } from '../common/models/catalog';
import type { Product } from '../common/models/product';
import {
  getCatalogCategoryLabel,
  getProductAccentColor,
  getProductStatusLabel,
  getProductVisualInitial,
} from '../common/libs/productCatalog';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { loginPathFor } from '../common/libs/returnTo';
import { useAuthStore } from '../common/stores/useAuthStore';
import { useFavoritesStore } from '../common/stores/useFavoritesStore';
import { useAddToCart } from '../hooks/useAddToCart';
import { CartNotice } from '../components/CartNotice/CartNotice';
import { CatalogProductCard } from '../components/ProductCard/CatalogProductCard';
import { ProductCatalogSidebar } from '../components/ProductCatalogSidebar/ProductCatalogSidebar';
import { Button } from '../components/Button/Button';
import { cn } from '../common/libs/cn';

const PAGE_SIZE = 12;
const ALL_CATEGORY = 'all';

export default function ProductsPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY);
  const [filterSearch, setFilterSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const forceNextFetchRef = useRef(false);

  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const favoriteIds = useFavoritesStore((state) => state.favoriteIds);
  const pendingFavoriteIds = useFavoritesStore((state) => state.pendingIds);
  const ensureFavoritesLoaded = useFavoritesStore((state) => state.ensureLoaded);
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const [favoriteError, setFavoriteError] = useState<string | null>(null);
  const { addToCart, pending: adding, notice } = useAddToCart();

  useEffect(() => {
    if (isAuthenticated) {
      void ensureFavoritesLoaded();
    }
  }, [isAuthenticated, ensureFavoritesLoaded]);

  const handleToggleFavorite = async (product: Product) => {
    if (!isAuthenticated) {
      navigate(loginPathFor(APP_CONSTANTS.ROUTES.PRODUCTS));
      return;
    }
    setFavoriteError(null);
    try {
      await toggleFavorite(product.id);
    } catch (err) {
      setFavoriteError(readApiError(err, 'Không thể cập nhật trạng thái yêu thích.'));
    }
  };

  const handleAddToCart = (product: Product) => {
    if (adding) return;
    const sellable = (product.variants ?? []).filter((variant) => variant.availableQuantity > 0);
    if (sellable.length === 1) {
      void addToCart(sellable[0].id, 1, product.name);
      return;
    }
    navigate(generatePath(APP_CONSTANTS.ROUTES.PRODUCT_DETAIL, { id: product.id }));
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await catalogApi.listCategories();
        if (!cancelled) {
          setCategories(result.items);
        }
      } catch {
        // Category filter là phụ; khi lỗi vẫn hiển thị danh sách không filter.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const force = forceNextFetchRef.current;
    forceNextFetchRef.current = false;
    (async () => {
      try {
        const result = await catalogApi.listProducts(
          {
            page,
            pageSize: PAGE_SIZE,
            categoryId: selectedCategory !== ALL_CATEGORY ? selectedCategory : undefined,
          },
          force ? { force: true } : undefined
        );
        if (cancelled) return;
        setProducts(result.items.map(mapProductDto));
        setTotalPages(result.totalPages);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(readApiError(err, 'Không thể tải danh sách kênh.'));
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedCategory, page, reloadKey]);

  const visibleProducts = useMemo(() => {
    const normalized = filterSearch.trim().toLowerCase();
    if (!normalized) return products;
    return products.filter(
      (product) =>
        product.name.toLowerCase().includes(normalized) ||
        product.description.toLowerCase().includes(normalized) ||
        product.category.toLowerCase().includes(normalized)
    );
  }, [products, filterSearch]);

  const categoryOptions = useMemo(
    () => [
      { key: ALL_CATEGORY, label: 'Tất cả' },
      ...categories.map((category) => ({ key: category.id, label: category.name })),
    ],
    [categories]
  );

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setFilterSearch('');
    setPage(1);
    setLoading(true);
    setError(null);
  };

  const handlePageChange = (pageNumber: number) => {
    setPage(pageNumber);
    setLoading(true);
    setError(null);
  };

  const handleResetFilter = () => {
    setFilterSearch('');
    setSelectedCategory(ALL_CATEGORY);
    setPage(1);
    setLoading(true);
    setError(null);
  };

  const handleRetry = () => {
    forceNextFetchRef.current = true;
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  };

  return (
    <div className="w-full py-8 text-[#f1f5ff]">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-start lg:px-8">
        <ProductCatalogSidebar
          categories={categoryOptions}
          selectedCategory={selectedCategory}
          searchValue={filterSearch}
          onSearchChange={setFilterSearch}
          onCategoryChange={handleCategoryChange}
          onReset={handleResetFilter}
        />

        <main className="min-w-0 flex-1">
          <header className="mb-6 flex flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
              Sàn tài khoản TikTok
            </h1>
            <p className="text-sm text-[#b4c2e0]">
              Mỗi ô là một tài khoản cụ thể kèm ảnh kiểm chứng từ chủ shop.
            </p>
          </header>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div
                  key={item}
                  className="galaxy-glass h-[310px] animate-pulse rounded-2xl p-4"
                >
                  <div className="aspect-[4/3] w-full rounded-xl bg-white/5" />
                  <div className="mt-4 h-4 w-2/3 rounded bg-white/5" />
                  <div className="mt-2 h-5 w-1/2 rounded bg-white/5" />
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="galaxy-glass flex min-h-[260px] flex-col items-center justify-center rounded-2xl px-6 text-center">
              <h2 className="text-base font-bold text-[#f1f5ff]">Không thể tải danh sách kênh</h2>
              <p className="mt-2 max-w-md text-sm text-[#b4c2e0]">{error}</p>
              <Button type="button" variant="primary" size="sm" onClick={handleRetry} className="mt-4">
                Thử lại
              </Button>
            </div>
          ) : visibleProducts.length > 0 ? (
            <div className="flex flex-col gap-4">
              <CartNotice notice={notice} />
              {favoriteError && (
                <div
                  className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                  role="alert"
                >
                  {favoriteError}
                </div>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product) => (
                  <CatalogProductCard
                    key={product.id}
                    product={product}
                    categoryLabel={getCatalogCategoryLabel(product)}
                    visualInitial={getProductVisualInitial(product)}
                    accentColor={getProductAccentColor(product)}
                    statusLabel={getProductStatusLabel(product)}
                    onAddToCart={handleAddToCart}
                    isFavorite={isAuthenticated && favoriteIds.includes(product.id)}
                    favoritePending={pendingFavoriteIds.includes(product.id)}
                    onToggleFavorite={(item) => void handleToggleFavorite(item)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="galaxy-glass flex min-h-[260px] flex-col items-center justify-center rounded-2xl px-6 text-center">
              <Storefront size={36} weight="duotone" className="mb-3 text-sky-300/70" />
              <h2 className="text-base font-bold text-[#f1f5ff]">Không có kênh phù hợp</h2>
              <p className="mt-1.5 max-w-md text-sm text-[#b4c2e0]">
                Thử đổi từ khóa hoặc đặt lại bộ lọc để xem toàn bộ sàn kênh.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleResetFilter}
                className="mt-4"
              >
                Đặt lại bộ lọc
              </Button>
            </div>
          )}

          {totalPages > 1 && (
            <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Phân trang sàn kênh">
              {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  onClick={() => handlePageChange(pageNumber)}
                  className={cn(
                    'h-9 w-9 rounded-full border text-sm font-bold tabular-nums transition-colors cursor-pointer',
                    page === pageNumber
                      ? 'border-sky-400 bg-sky-500 text-slate-950'
                      : 'border-sky-300/20 bg-[#0b1328]/80 text-[#b4c2e0] hover:bg-[#142042] hover:text-white'
                  )}
                >
                  {pageNumber}
                </button>
              ))}
            </nav>
          )}
        </main>
      </div>
    </div>
  );
}
