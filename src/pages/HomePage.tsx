import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Broadcast,
  CheckCircle,
  Lightning,
  QrCode,
  Storefront,
  TrendUp,
} from '@phosphor-icons/react';
import { APP_CONSTANTS } from '../common/const/app';
import { catalogApi } from '../common/apis/catalogApi';
import { mapListingDto } from '../common/mapping/catalog';
import type { Product } from '../common/models/product';
import { formatCurrency } from '../common/libs/formatter';
import { getCatalogCategoryLabel, getProductStatusLabel } from '../common/libs/productCatalog';
import { Button } from '../components/Button/Button';
import { Chip } from '../components/Chip/Chip';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [shouldLoadFeatured, setShouldLoadFeatured] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [loadingFeatured, setLoadingFeatured] = useState(true);
  const featuredSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (shouldLoadFeatured) return;
    const node = featuredSectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadFeatured(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoadFeatured]);

  useEffect(() => {
    if (!shouldLoadFeatured) return;
    let cancelled = false;
    (async () => {
      try {
        const result = await catalogApi.listListings({ page: 1, pageSize: 4, sort: 'newest' });
        if (!cancelled) {
          setFeaturedProducts(result.items.map(mapListingDto));
        }
      } catch {
        if (!cancelled) {
          setFeaturedProducts([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingFeatured(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shouldLoadFeatured]);

  return (
    <div className="w-full flex flex-col text-[#f1f5ff]">
      {/* 1. HERO SECTION: Asymmetric Split */}
      <section className="w-full border-b border-sky-300/15">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pt-14 lg:pb-20">
          {/* Left Copy Column */}
          <div className="flex flex-col items-start gap-5 lg:col-span-6">
            <span className="hero-enter font-mono text-xs font-bold uppercase tracking-[0.16em] text-sky-300">
              Sàn Kênh TikTok &amp; Dịch Vụ Buff
            </span>

            <h1 className="hero-enter hero-enter-delay-1 text-4xl font-extrabold tracking-tight text-[#f1f5ff] leading-[1.1] sm:text-5xl lg:text-[52px]">
              Sở hữu kênh TikTok chuẩn{' '}
              <span className="galaxy-gradient-text">và tăng trưởng thật</span>
            </h1>

            <p className="hero-enter hero-enter-delay-2 max-w-[52ch] text-base leading-relaxed text-[#b4c2e0] sm:text-lg">
              Chọn trực tiếp từng kênh TikTok có ảnh kiểm chứng hoặc đặt đơn buff tương tác tự động, bảo hành minh bạch.
            </p>

            <div className="hero-enter hero-enter-delay-3 flex flex-wrap items-center gap-3 pt-1">
              <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
                <Button variant="primary" size="lg" className="group">
                  Khám phá sàn kênh
                  <ArrowRight
                    size={18}
                    weight="bold"
                    className="transition-transform duration-150 ease-[var(--ease-out)] group-hover:translate-x-0.5"
                  />
                </Button>
              </Link>
              <Link to={APP_CONSTANTS.ROUTES.BUFF}>
                <Button variant="secondary" size="lg">
                  Đặt đơn Buff
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Visual Column */}
          <div className="hero-enter hero-enter-delay-2 lg:col-span-6">
            <div className="galaxy-glass overflow-hidden rounded-2xl">
              <img
                src="https://picsum.photos/seed/tiktok-creator-workspace/960/640"
                alt="Không gian sáng tạo nội dung và quản lý kênh TikTok"
                className="h-[260px] w-full bg-[#070d1f] object-cover sm:h-[320px]"
                loading="eager"
              />
              <div className="grid grid-cols-1 divide-y divide-sky-300/15 border-t border-sky-300/15 bg-[#081024]/80 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <Link
                  to={APP_CONSTANTS.ROUTES.PRODUCTS}
                  className="group flex items-center gap-3.5 p-4 transition-colors duration-150 hover:bg-white/5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/15 text-sky-300 transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-105">
                    <Storefront size={20} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#f1f5ff]">Sàn kênh TikTok</div>
                    <div className="text-xs text-[#9fb0d4]">Xem từng ô kênh kèm ảnh riêng</div>
                  </div>
                </Link>

                <Link
                  to={APP_CONSTANTS.ROUTES.BUFF}
                  className="group flex items-center gap-3.5 p-4 transition-colors duration-150 hover:bg-white/5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-300/20 bg-indigo-400/15 text-indigo-300 transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-105">
                    <TrendUp size={20} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#f1f5ff]">Buff tương tác</div>
                    <div className="text-xs text-[#9fb0d4]">Tăng lượt thích, theo dõi, xem theo link</div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED TIKTOK CHANNELS (Marketplace Grid Preview) */}
      <section ref={featuredSectionRef} className="w-full py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
                Kênh TikTok đang mở bán
              </h2>
              <p className="max-w-[60ch] text-sm text-[#b4c2e0] sm:text-base">
                Mỗi ô là một tài khoản cụ thể với ảnh chụp thực tế và mức giá niêm yết rõ ràng.
              </p>
            </div>
            <Link
              to={APP_CONSTANTS.ROUTES.PRODUCTS}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-300 hover:text-sky-200 whitespace-nowrap"
            >
              Xem toàn bộ sàn
              <ArrowRight size={16} weight="bold" />
            </Link>
          </div>

          {loadingFeatured ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((slot) => (
                <div
                  key={slot}
                  className="galaxy-glass h-[320px] animate-pulse rounded-2xl p-4"
                >
                  <div className="h-44 w-full rounded-xl bg-white/5" />
                  <div className="mt-4 h-4 w-2/3 rounded bg-white/5" />
                  <div className="mt-2 h-5 w-1/2 rounded bg-white/5" />
                </div>
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => (
                <article
                  key={product.id}
                  className="galaxy-glass card-interactive flex flex-col overflow-hidden rounded-2xl"
                >
                  <Link to={`/products/${product.id}`} className="block overflow-hidden bg-[#070d1f]">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="card-media-zoom aspect-[4/3] w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-[#070d1f] text-[#7c8eb5]">
                        <Broadcast size={32} weight="duotone" />
                        <span className="text-xs font-medium">Chưa có ảnh kênh</span>
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-full border border-sky-300/20 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#c7d7f9]">
                          {getCatalogCategoryLabel(product)}
                        </span>
                        <Chip status={product.status} className="px-2.5 py-0.5 text-[11px]">
                          {getProductStatusLabel(product)}
                        </Chip>
                      </div>
                      <Link
                        to={`/products/${product.id}`}
                        className="line-clamp-2 text-base font-bold text-[#f1f5ff] transition-colors duration-150 hover:text-sky-300"
                      >
                        {product.name}
                      </Link>
                    </div>

                    <div className="flex items-center justify-between border-t border-sky-300/15 pt-3">
                      <div>
                        <div className="text-[11px] font-medium text-[#7c8eb5]">Giá bán</div>
                        <div className="font-mono text-base font-bold tabular-nums text-sky-300">
                          {formatCurrency(product.price)}
                        </div>
                      </div>
                      <Link to={`/products/${product.id}`}>
                        <Button variant="secondary" size="sm">
                          Chi tiết
                        </Button>
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="galaxy-glass flex flex-col items-center justify-center gap-3 rounded-2xl px-6 py-12 text-center">
              <Storefront size={36} weight="duotone" className="text-sky-300/70" />
              <div className="text-base font-bold text-[#f1f5ff]">
                Kho kênh đang được cập nhật
              </div>
              <p className="max-w-md text-sm text-[#b4c2e0]">
                Truy cập sàn kênh để xem danh sách mới nhất hoặc chuyển sang đặt đơn buff tương tác.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
                  <Button variant="primary" size="sm">Khám phá sàn kênh</Button>
                </Link>
                <Link to={APP_CONSTANTS.ROUTES.BUFF}>
                  <Button variant="secondary" size="sm">Đặt đơn Buff</Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. TWO CORE SERVICES (Asymmetric 2-Column Split) */}
      <section className="w-full py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
              Hai dịch vụ trọng tâm tại shop
            </h2>
            <p className="max-w-[65ch] text-sm text-[#b4c2e0] sm:text-base">
              Tập trung đúng hai nhu cầu cốt lõi cho người xây kênh và bán hàng trực tuyến.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="galaxy-glass card-interactive flex flex-col justify-between gap-6 rounded-2xl border-sky-400/30 p-7 lg:col-span-7">
              <div className="flex flex-col gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#0ea5e9] to-[#2563eb] text-white shadow-[0_0_20px_rgba(14,165,233,0.35)]">
                  <Storefront size={22} weight="duotone" />
                </div>
                <h3 className="text-xl font-extrabold text-[#f1f5ff]">
                  Bán tài khoản TikTok theo sàn
                </h3>
                <p className="max-w-[55ch] text-sm leading-relaxed text-[#b4c2e0]">
                  Mỗi ô trên sàn đại diện cho một kênh TikTok cụ thể kèm ảnh chụp thực tế do chủ shop tải lên. Người mua xem rõ thông tin, chọn đúng kênh cần mua và nhận bàn giao nhanh chóng.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-sky-300">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle size={16} weight="fill" />
                  Ảnh riêng từng kênh
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle size={16} weight="fill" />
                  Kiểm tra trước khi mua
                </span>
              </div>
              <div>
                <Link to={APP_CONSTANTS.ROUTES.PRODUCTS}>
                  <Button variant="primary" size="md">
                    Khám phá sàn kênh
                    <ArrowRight size={16} weight="bold" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="galaxy-glass card-interactive flex flex-col justify-between gap-6 rounded-2xl p-7 lg:col-span-5">
              <div className="flex flex-col gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-300/25 bg-sky-400/15 text-sky-300">
                  <Lightning size={22} weight="duotone" />
                </div>
                <h3 className="text-xl font-extrabold text-[#f1f5ff]">
                  Buff tương tác đa nền tảng
                </h3>
                <p className="text-sm leading-relaxed text-[#b4c2e0]">
                  Hỗ trợ tăng lượt thích, theo dõi, lượt xem cho TikTok, Facebook và YouTube. Dán đường dẫn bài viết hoặc kênh, chọn gói phù hợp và theo dõi tiến độ trực tiếp.
                </p>
              </div>
              <div>
                <Link to={APP_CONSTANTS.ROUTES.BUFF}>
                  <Button variant="secondary" size="md">
                    Đặt đơn Buff
                    <ArrowRight size={16} weight="bold" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS (3-Step Horizontal Flow) */}
      <section className="w-full border-y border-sky-300/15 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#f1f5ff] sm:text-3xl">
              Quy trình mua hàng gọn nhẹ
            </h2>
            <p className="max-w-[60ch] text-sm text-[#b4c2e0] sm:text-base">
              Hoàn tất từ bước tạo tài khoản đến nhận kênh hoặc chạy đơn chỉ trong vài phút.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="galaxy-glass card-interactive flex flex-col gap-3 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
                  <Storefront size={20} weight="duotone" />
                </div>
                <span className="font-mono text-xs font-bold text-[#7c8eb5]">01</span>
              </div>
              <h3 className="text-base font-bold text-[#f1f5ff]">Xem tài khoản</h3>
              <p className="text-sm leading-relaxed text-[#b4c2e0]">
                Duyệt sàn kênh TikTok, xem ảnh chụp thực tế và thông số chi tiết của từng tài khoản.
              </p>
            </div>

            <div className="galaxy-glass card-interactive flex flex-col gap-3 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
                  <CheckCircle size={20} weight="duotone" />
                </div>
                <span className="font-mono text-xs font-bold text-[#7c8eb5]">02</span>
              </div>
              <h3 className="text-base font-bold text-[#f1f5ff]">Thêm vào giỏ</h3>
              <p className="text-sm leading-relaxed text-[#b4c2e0]">
                Chọn kênh hoặc gói phù hợp và thêm vào giỏ hàng để kiểm tra lại trước khi thanh toán.
              </p>
            </div>

            <div className="galaxy-glass card-interactive flex flex-col gap-3 rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-300">
                  <QrCode size={20} weight="duotone" />
                </div>
                <span className="font-mono text-xs font-bold text-[#7c8eb5]">03</span>
              </div>
              <h3 className="text-base font-bold text-[#f1f5ff]">Mua &amp; nhận kênh</h3>
              <p className="text-sm leading-relaxed text-[#b4c2e0]">
                Thanh toán nhanh qua số dư ví và nhận thông tin tài khoản ngay sau khi xác nhận.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BOTTOM CONVERSION BANNER */}
      <section className="w-full py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="galaxy-glass flex flex-col items-start justify-between gap-6 rounded-2xl border-sky-400/25 px-6 py-10 text-[#f1f5ff] sm:px-10 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Sẵn sàng chọn kênh hoặc lên đơn đầu tiên?
              </h2>
              <p className="max-w-[58ch] text-sm text-[#b4c2e0] sm:text-base">
                Tạo tài khoản miễn phí để theo dõi đơn hàng và nạp ví nhanh qua QR ngân hàng.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to={APP_CONSTANTS.ROUTES.REGISTER}>
                <Button variant="primary" size="lg">
                  Đăng ký tài khoản
                </Button>
              </Link>
              <Link to={APP_CONSTANTS.ROUTES.POLICY}>
                <Button variant="secondary" size="lg">
                  Xem chính sách
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
