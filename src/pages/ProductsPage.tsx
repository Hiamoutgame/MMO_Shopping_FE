import { useEffect, useMemo, useRef, useState } from 'react';
import { generatePath, useNavigate } from 'react-router-dom';
import {
  ArrowCounterClockwise,
  Funnel,
  MagnifyingGlass,
  Storefront,
} from '@phosphor-icons/react';
import { catalogApi } from '../common/apis/catalogApi';
import { mapProductDto } from '../common/mapping/catalog';
import type { CategoryDto } from '../common/models/catalog';
import type { AccountAvailability, Product } from '../common/models/product';
import {
  getCatalogCategoryLabel,
  getProductStatusLabel,
} from '../common/libs/productCatalog';
import { APP_CONSTANTS } from '../common/const/app';
import { readApiError } from '../common/libs/apiError';
import { loginPathFor } from '../common/libs/returnTo';
import { useAuthStore } from '../common/stores/useAuthStore';
import { useFavoritesStore } from '../common/stores/useFavoritesStore';
import { useAddToCart } from '../hooks/useAddToCart';
import { CartNotice } from '../components/CartNotice/CartNotice';
import { CatalogProductCard } from '../components/ProductCard/CatalogProductCard';
import { Button } from '../components/Button/Button';
import { Pagination } from '../components/Pagination/Pagination';
import { cn } from '../common/libs/cn';

const PAGE_SIZE = 12;
const ALL_CATEGORY = 'all';

type AvailabilityFilter = 'ALL' | AccountAvailability;

const AVAILABILITY_OPTIONS: Array<{ key: AvailabilityFilter; label: string }> = [
  { key: 'ALL', label: 'Tất cả trạng thái' },
  { key: 'AVAILABLE', label: 'Còn hàng' },
  { key: 'RESERVED', label: 'Đang giữ' },
  { key: 'SOLD', label: 'Đã bán' },
];

const FOLLOWER_PRESETS: Array<{ key: string; label: string; min: number }> = [
  { key: 'all', label: 'Tất cả', min: 0 },
  { key: '1k', label: '1K+', min: 1_000 },
  { key: '10k', label: '10K+', min: 10_000 },
  { key: '30k', label: '30K+', min: 30_000 },
  { key: '100k', label: '100K+', min: 100_000 },
];

export default function ProductsPage() {
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>(ALL_CATEGORY);
  const [filterSearch, setFilterSearch] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minFollowerKey, setMinFollowerKey] = useState('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>('ALL');
  const [showFilters, setShowFilters] = useState(false);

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

  const handlePurchaseAction = (product: Product) => {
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
            minPrice: minPrice.trim() || undefined,
            maxPrice: maxPrice.trim() || undefined,
            inStock: availabilityFilter === 'AVAILABLE' ? true : undefined,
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
  }, [selectedCategory, minPrice, maxPrice, availabilityFilter, page, reloadKey]);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const product of products) {
      for (const tag of product.tags ?? []) {
        tagSet.add(tag);
      }
    }
    return Array.from(tagSet);
  }, [products]);

  const visibleProducts = useMemo(() => {
    const normalized = filterSearch.trim().toLowerCase();
    const minFollowers = FOLLOWER_PRESETS.find((preset) => preset.key === minFollowerKey)?.min ?? 0;

    return products.filter((product) => {
      if (normalized) {
        const matchesSearch =
          product.name.toLowerCase().includes(normalized) ||
          product.description.toLowerCase().includes(normalized) ||
          product.category.toLowerCase().includes(normalized) ||
          (product.maskedUsername ?? '').toLowerCase().includes(normalized);
        if (!matchesSearch) return false;
      }

      if (selectedTags.length > 0) {
        const productTags = product.tags ?? [];
        const hasAllTags = selectedTags.every((tag) => productTags.includes(tag));
        if (!hasAllTags) return false;
      }

      if (minFollowers > 0 && (product.followerCount ?? 0) < minFollowers) {
        return false;
      }

      if (availabilityFilter !== 'ALL') {
        const status = product.availabilityStatus ?? (product.status === 'online' ? 'AVAILABLE' : 'SOLD');
        if (status !== availabilityFilter) return false;
      }

      return true;
    });
  }, [products, filterSearch, selectedTags, minFollowerKey, availabilityFilter]);

  const categoryOptions = useMemo(
    () => [
      { key: ALL_CATEGORY, label: 'Tất cả' },
      ...categories.map((category) => ({ key: category.id, label: category.name })),
    ],
    [categories]
  );

  const activeFilterCount =
    selectedTags.length +
    (minPrice.trim() ? 1 : 0) +
    (maxPrice.trim() ? 1 : 0) +
    (minFollowerKey !== 'all' ? 1 : 0) +
    (availabilityFilter !== 'ALL' ? 1 : 0);

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category);
    setPage(1);
    setLoading(true);
    setError(null);
  };

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleResetFilter = () => {
    setFilterSearch('');
    setSelectedCategory(ALL_CATEGORY);
    setSelectedTags([]);
    setMinPrice('');
    setMaxPrice('');
    setMinFollowerKey('all');
    setAvailabilityFilter('ALL');
    setPage(1);
    setLoading(true);
    setError(null);
  };

  const handlePageChange = (pageNumber: number) => {
    setPage(pageNumber);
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
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
        {/* Header & Category/Filter Bar */}
        <header className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
                Danh sách kênh
              </h1>
              <p className="mt-1 text-sm text-[#b4c2e0]">
                Mỗi tài khoản TikTok là một sản phẩm độc lập kèm ảnh kiểm chứng và thông số công khai.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <label className="relative">
                <span className="sr-only">Tìm kiếm kênh</span>
                <MagnifyingGlass
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7c8eb5]"
                />
                <input
                  type="search"
                  value={filterSearch}
                  onChange={(event) => setFilterSearch(event.target.value)}
                  placeholder="Tìm kênh, @username..."
                  className="h-10 w-52 rounded-full border border-white/15 bg-[#0b1224]/90 pl-9 pr-3 text-sm text-[#f1f5ff] outline-none placeholder:text-[#7c8eb5] focus:border-amber-400/60 sm:w-64"
                />
              </label>

              <button
                type="button"
                onClick={() => setShowFilters((prev) => !prev)}
                aria-expanded={showFilters}
                className={cn(
                  'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-bold transition-colors cursor-pointer',
                  showFilters || activeFilterCount > 0
                    ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                    : 'border-white/15 bg-[#0b1224]/90 text-[#d8e3ff] hover:border-white/30'
                )}
              >
                <Funnel size={16} weight="bold" />
                <span>Bộ lọc</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1.5 text-[11px] font-extrabold text-[#111827]">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {categoryOptions.map((category) => {
              const isActive = selectedCategory === category.key;
              return (
                <button
                  key={category.key}
                  type="button"
                  onClick={() => handleCategoryChange(category.key)}
                  className={cn(
                    'rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    isActive
                      ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                      : 'border-white/10 bg-[#0b1224]/80 text-[#b4c2e0] hover:border-white/25 hover:text-white'
                  )}
                >
                  {category.label}
                </button>
              );
            })}
          </div>

          {/* Expandable Advanced Filters */}
          {showFilters && (
            <div className="galaxy-glass flex flex-col gap-4 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap gap-4">
                {/* Price Range */}
                <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                    Khoảng giá (VNĐ)
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      value={minPrice}
                      onChange={(e) => {
                        setMinPrice(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Từ"
                      className="h-9 w-full rounded-xl border border-white/15 bg-[#060b18]/80 px-3 text-xs text-[#f1f5ff] outline-none placeholder:text-[#7c8eb5] focus:border-amber-400/60"
                    />
                    <span className="text-xs text-[#7c8eb5]">–</span>
                    <input
                      type="number"
                      min={0}
                      value={maxPrice}
                      onChange={(e) => {
                        setMaxPrice(e.target.value);
                        setPage(1);
                      }}
                      placeholder="Đến"
                      className="h-9 w-full rounded-xl border border-white/15 bg-[#060b18]/80 px-3 text-xs text-[#f1f5ff] outline-none placeholder:text-[#7c8eb5] focus:border-amber-400/60"
                    />
                  </div>
                </div>

                {/* Follower Count */}
                <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                    Lượng Follower tối thiểu
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {FOLLOWER_PRESETS.map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setMinFollowerKey(preset.key)}
                        className={cn(
                          'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                          minFollowerKey === preset.key
                            ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                            : 'border-white/10 bg-[#060b18]/70 text-[#b4c2e0] hover:border-white/25'
                        )}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Availability */}
                <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                    Trạng thái
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setAvailabilityFilter(opt.key);
                          setPage(1);
                        }}
                        className={cn(
                          'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                          availabilityFilter === opt.key
                            ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                            : 'border-white/10 bg-[#060b18]/70 text-[#b4c2e0] hover:border-white/25'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tags */}
              {availableTags.length > 0 && (
                <div className="flex flex-col gap-1.5 border-t border-white/10 pt-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#9fb0d4]">
                    Đặc điểm kênh (Tags)
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {availableTags.map((tag) => {
                      const active = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={cn(
                            'rounded-full border px-3 py-1 text-xs font-semibold transition-colors cursor-pointer',
                            active
                              ? 'border-sky-400/60 bg-sky-400/20 text-sky-200'
                              : 'border-white/10 bg-[#060b18]/70 text-[#b4c2e0] hover:border-white/25'
                          )}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={handleResetFilter}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-bold text-[#d8e3ff] hover:bg-white/10 cursor-pointer"
                >
                  <ArrowCounterClockwise size={14} weight="bold" />
                  <span>Đặt lại bộ lọc</span>
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Product List: Horizontal Flex Container with Wrapping */}
        {loading ? (
          <div className="flex flex-wrap gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
              <div
                key={item}
                className="galaxy-glass h-[350px] w-full animate-pulse rounded-2xl p-4 sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-10.67px)] xl:w-[calc(25%-12px)]"
              >
                <div className="aspect-[4/3] w-full rounded-xl bg-white/5" />
                <div className="mt-4 h-4 w-2/3 rounded bg-white/5" />
                <div className="mt-2 h-4 w-1/3 rounded bg-white/5" />
                <div className="mt-8 h-10 w-full rounded-full bg-white/5" />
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
          <div className="flex flex-col gap-6">
            <CartNotice notice={notice} />
            {favoriteError && (
              <div
                className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
                role="alert"
              >
                {favoriteError}
              </div>
            )}

            <div className="flex flex-wrap items-stretch gap-4">
              {visibleProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex w-full sm:w-[calc(50%-8px)] lg:w-[calc(33.333%-10.67px)] xl:w-[calc(25%-12px)]"
                >
                  <CatalogProductCard
                    className="w-full"
                    product={product}
                    categoryLabel={getCatalogCategoryLabel(product)}
                    statusLabel={getProductStatusLabel(product)}
                    onAddToCart={handlePurchaseAction}
                    isFavorite={isAuthenticated && favoriteIds.includes(product.id)}
                    favoritePending={pendingFavoriteIds.includes(product.id)}
                    onToggleFavorite={(item) => void handleToggleFavorite(item)}
                  />
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={handlePageChange}
              />
            )}
          </div>
        ) : (
          <div className="galaxy-glass flex min-h-[260px] flex-col items-center justify-center rounded-2xl px-6 text-center">
            <Storefront size={36} weight="duotone" className="mb-3 text-amber-300/70" />
            <h2 className="text-base font-bold text-[#f1f5ff]">Không tìm thấy kênh phù hợp</h2>
            <p className="mt-1 text-sm text-[#b4c2e0]">
              Thử thay đổi bộ lọc hoặc đặt lại để xem tất cả tài khoản đang bán.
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
      </div>
    </div>
  );
}
