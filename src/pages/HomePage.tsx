import { useEffect, useState } from 'react';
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
import { mapProductDto } from '../common/mapping/catalog';
import type { Product } from '../common/models/product';
import { formatCurrency } from '../common/libs/formatter';
import { getCatalogCategoryLabel, getProductStatusLabel } from '../common/libs/productCatalog';
import { Button } from '../components/Button/Button';
import { Chip } from '../components/Chip/Chip';

export default function HomePage() {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await catalogApi.listProducts({ page: 1, pageSize: 4 });
        if (!cancelled) {
          setFeaturedProducts(result.items.map(mapProductDto));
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
  }, []);

  return (
    <div className="w-full flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* 1. HERO SECTION: Asymmetric Split */}
      <section className="w-full border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pt-10 pb-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:pt-14 lg:pb-20">
          {/* Left Copy Column (Max 4 text elements) */}
          <div className="flex flex-col items-start gap-5 lg:col-span-6">
            <span className="hero-enter font-mono text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
              Sàn Kênh TikTok &amp; Dịch Vụ Buff
            </span>

            <h1 className="hero-enter hero-enter-delay-1 text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.1] sm:text-5xl lg:text-[52px]">
              Sở hữu kênh TikTok chuẩn{' '}
              <span className="text-emerald-600">và tăng trưởng thật</span>
            </h1>

            <p className="hero-enter hero-enter-delay-2 max-w-[52ch] text-base leading-relaxed text-slate-600 sm:text-lg">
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
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#F8FAFC] shadow-sm">
              <img
                src="https://picsum.photos/seed/tiktok-creator-workspace/960/640"
                alt="Không gian sáng tạo nội dung và quản lý kênh TikTok"
                className="h-[260px] w-full bg-slate-100 object-cover sm:h-[320px]"
                loading="eager"
              />
              <div className="grid grid-cols-1 divide-y divide-slate-200 border-t border-slate-200 bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <Link
                  to={APP_CONSTANTS.ROUTES.PRODUCTS}
                  className="group flex items-center gap-3.5 p-4 transition-colors duration-150 hover:bg-slate-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-105">
                    <Storefront size={20} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">Sàn kênh TikTok</div>
                    <div className="text-xs text-slate-500">Xem từng ô kênh kèm ảnh riêng</div>
                  </div>
                </Link>

                <Link
                  to={APP_CONSTANTS.ROUTES.BUFF}
                  className="group flex items-center gap-3.5 p-4 transition-colors duration-150 hover:bg-slate-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-105">
                    <TrendUp size={20} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900">Buff tương tác</div>
                    <div className="text-xs text-slate-500">Like, Follow, View theo link</div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED TIKTOK CHANNELS (Marketplace Grid Preview) */}
      <section className="w-full bg-[#F1F5F9] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                Kênh TikTok đang mở bán
              </h2>
              <p className="max-w-[60ch] text-sm text-slate-600 sm:text-base">
                Mỗi ô là một tài khoản cụ thể với ảnh chụp thực tế và mức giá niêm yết rõ ràng.
              </p>
            </div>
            <Link
              to={APP_CONSTANTS.ROUTES.PRODUCTS}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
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
                  className="h-[320px] animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="h-44 w-full rounded-xl bg-slate-100" />
                  <div className="mt-4 h-4 w-2/3 rounded bg-slate-100" />
                  <div className="mt-2 h-5 w-1/2 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : featuredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featuredProducts.map((product) => (
                <article
                  key={product.id}
                  className="card-interactive flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-emerald-300 hover:shadow-md"
                >
                  <Link to={`/products/${product.id}`} className="block overflow-hidden bg-slate-100">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="card-media-zoom aspect-[4/3] w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-slate-100 text-slate-400">
                        <Broadcast size={32} weight="duotone" />
                        <span className="text-xs font-medium">Chưa có ảnh kênh</span>
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-4">
                    <div>
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                          {getCatalogCategoryLabel(product)}
                        </span>
                        <Chip status={product.status} className="px-2.5 py-0.5 text-[11px]">
                          {getProductStatusLabel(product)}
                        </Chip>
                      </div>
                      <Link
                        to={`/products/${product.id}`}
                        className="line-clamp-2 text-base font-bold text-slate-900 transition-colors duration-150 hover:text-emerald-700"
                      >
                        {product.name}
                      </Link>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                      <div>
                        <div className="text-[11px] font-medium text-slate-500">Giá bán</div>
                        <div className="font-mono text-base font-bold tabular-nums text-slate-900">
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
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
              <Storefront size={36} weight="duotone" className="text-slate-400" />
              <div className="text-base font-bold text-slate-900">
                Kho kênh đang được cập nhật
              </div>
              <p className="max-w-md text-sm text-slate-600">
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

      {/* 3. TWO CORE SERVICES (Asymmetric 2-Column Split - REQ-01) */}
      <section className="w-full bg-[#F8FAFC] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Hai dịch vụ trọng tâm tại shop
            </h2>
            <p className="max-w-[65ch] text-sm text-slate-600 sm:text-base">
              Tập trung đúng hai nhu cầu cốt lõi cho người xây kênh và bán hàng trực tuyến.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-7 lg:col-span-7">
              <div className="flex flex-col gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white">
                  <Storefront size={22} weight="duotone" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Bán tài khoản TikTok theo sàn
                </h3>
                <p className="max-w-[55ch] text-sm leading-relaxed text-slate-700">
                  Mỗi ô trên sàn đại diện cho một kênh TikTok cụ thể kèm ảnh chụp thực tế do chủ shop tải lên. Người mua xem rõ thông tin, chọn đúng kênh cần mua và nhận bàn giao nhanh chóng.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-emerald-800">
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

            <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-7 shadow-xs lg:col-span-5">
              <div className="flex flex-col gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Lightning size={22} weight="duotone" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Buff tương tác đa nền tảng
                </h3>
                <p className="text-sm leading-relaxed text-slate-600">
                  Hỗ trợ tăng Like, Follow, View cho TikTok, Facebook và YouTube. Dán đường dẫn bài viết hoặc kênh, chọn gói phù hợp và theo dõi tiến độ trực tiếp.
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
      <section className="w-full border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex flex-col gap-2">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Quy trình mua hàng gọn nhẹ
            </h2>
            <p className="max-w-[60ch] text-sm text-slate-600 sm:text-base">
              Hoàn tất từ bước tạo tài khoản đến nhận kênh hoặc chạy đơn chỉ trong vài phút.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-emerald-700">
                  <Storefront size={20} weight="duotone" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">01</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Xem tài khoản</h3>
              <p className="text-sm leading-relaxed text-slate-600">
                Duyệt sàn kênh TikTok, xem ảnh chụp thực tế và thông số chi tiết của từng tài khoản.
              </p>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-emerald-700">
                  <CheckCircle size={20} weight="duotone" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">02</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Thêm vào giỏ</h3>
              <p className="text-sm leading-relaxed text-slate-600">
                Chọn kênh hoặc gói phù hợp và thêm vào giỏ hàng để kiểm tra lại trước khi thanh toán.
              </p>
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-emerald-700">
                  <QrCode size={20} weight="duotone" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">03</span>
              </div>
              <h3 className="text-base font-bold text-slate-900">Mua &amp; nhận kênh</h3>
              <p className="text-sm leading-relaxed text-slate-600">
                Thanh toán nhanh qua số dư ví và nhận thông tin tài khoản ngay sau khi xác nhận.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. BOTTOM CONVERSION BANNER */}
      <section className="w-full bg-[#F8FAFC] pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-slate-900 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-2">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Sẵn sàng chọn kênh hoặc lên đơn đầu tiên?
              </h2>
              <p className="max-w-[58ch] text-sm text-slate-300 sm:text-base">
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
                <Button
                  variant="secondary"
                  size="lg"
                  className="border-slate-700 bg-slate-800 text-white hover:bg-slate-700 hover:border-slate-600"
                >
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
