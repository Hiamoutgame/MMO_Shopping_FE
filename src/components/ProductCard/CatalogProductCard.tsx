import { Link } from 'react-router-dom';
import {
  DeviceMobile,
  Heart,
  Lightning,
  SealCheck,
  Users,
} from '@phosphor-icons/react';
import type { Product } from '../../common/models/product';
import { formatCompactNumber, formatCurrency } from '../../common/libs/formatter';
import { cn } from '../../common/libs/cn';
import { getAvailabilityBadgeLabel } from '../../common/libs/productCatalog';
import { AccountBadge } from '../AccountBadge/AccountBadge';

export interface CatalogProductCardProps {
  product: Product;
  categoryLabel: string;
  visualInitial?: string;
  accentColor?: string;
  statusLabel?: string;
  onAddToCart?: (product: Product) => void;
  isFavorite?: boolean;
  favoritePending?: boolean;
  onToggleFavorite?: (product: Product) => void;
  className?: string;
}

export function CatalogProductCard({
  product,
  categoryLabel,
  onAddToCart,
  isFavorite = false,
  favoritePending = false,
  onToggleFavorite,
  className,
}: CatalogProductCardProps) {
  const availability = product.availabilityStatus ?? (product.status === 'online' ? 'AVAILABLE' : product.status === 'offline' ? 'RESERVED' : 'SOLD');
  const isAvailable = availability === 'AVAILABLE' && product.status === 'online';

  const purchaseButtonLabel =
    availability === 'RESERVED'
      ? 'Đang giữ'
      : availability === 'SOLD' || !isAvailable
        ? 'Đã bán'
        : 'Mua ngay';

  return (
    <article
      className={cn(
        'galaxy-glass card-interactive flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#0b1224]/90',
        className
      )}
    >
      {/* Top: Preview Image + Category Badge + Favorite */}
      <div className="relative overflow-hidden bg-[#0e1526]">
        <Link to={`/products/${product.id}`} className="block overflow-hidden">
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              className="card-media-zoom aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 bg-[#141923] text-[#7c8eb5]">
              <DeviceMobile size={30} weight="duotone" className="text-[#9fb0d4]" />
              <span className="text-xs font-medium text-[#9fb0d4]">Ảnh minh chứng kênh</span>
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-wrap items-center gap-1.5">
          <AccountBadge
            variant="category"
            label={categoryLabel}
            className="bg-[#090e1c]/85 backdrop-blur-sm"
          />
          {!isAvailable && (
            <AccountBadge
              variant="availability"
              availability={availability}
              label={getAvailabilityBadgeLabel(availability)}
              className="bg-[#090e1c]/90 backdrop-blur-sm"
            />
          )}
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            disabled={favoritePending}
            aria-label={isFavorite ? 'Bỏ khỏi danh sách yêu thích' : 'Thêm vào danh sách yêu thích'}
            title={isFavorite ? 'Bỏ thích' : 'Yêu thích'}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onToggleFavorite(product);
            }}
            className={cn(
              'absolute top-2.5 right-2.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
              isFavorite
                ? 'border-rose-400/50 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                : 'border-white/20 bg-[#070d1f]/80 text-[#cbd5e1] hover:border-rose-300/40 hover:text-rose-200'
            )}
          >
            <Heart size={16} weight={isFavorite ? 'fill' : 'regular'} />
          </button>
        )}
      </div>

      {/* Body + Bottom Purchase Section */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="flex flex-col gap-2">
          <Link
            to={`/products/${product.id}`}
            className="line-clamp-2 min-h-[40px] text-[15px] font-bold leading-snug text-[#f1f5ff] transition-colors hover:text-amber-300"
          >
            {product.name}
          </Link>

          {product.maskedUsername && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#9fb0d4]">
              <span className="truncate font-mono">{product.maskedUsername}</span>
              {product.verifiedBadge && (
                <SealCheck size={14} weight="fill" className="shrink-0 text-amber-400" />
              )}
            </div>
          )}

          {(product.followerCount !== undefined || product.likeCount !== undefined) && (
            <div className="flex items-center gap-4 text-xs font-semibold text-[#b4c2e0]">
              <span className="inline-flex items-center gap-1.5">
                <Users size={14} weight="bold" className="text-[#7c8eb5]" />
                <span className="tabular-nums">{formatCompactNumber(product.followerCount ?? 0)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Heart size={14} weight="regular" className="text-[#7c8eb5]" />
                <span className="tabular-nums">{formatCompactNumber(product.likeCount ?? 0)}</span>
              </span>
            </div>
          )}

          {product.tags && product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {product.tags.slice(0, 2).map((tag) => (
                <AccountBadge key={tag} variant="tag" label={tag} />
              ))}
            </div>
          )}
        </div>

        {/* Aligned Purchase Section */}
        <div className="mt-auto flex flex-col gap-3 border-t border-white/10 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[#7c8eb5]">Giá bán</span>
            <span className="font-mono text-base font-extrabold tabular-nums text-[#f1f5ff]">
              {formatCurrency(product.price)}
            </span>
          </div>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onAddToCart?.(product)}
            className={cn(
              'inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold transition-[transform,filter,background-color] duration-150 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.98]',
              isAvailable
                ? 'bg-[#eeb738] text-[#111827] shadow-[0_6px_18px_rgba(238,183,56,0.25)] hover:brightness-110'
                : 'bg-white/10 text-[#7c8eb5]'
            )}
          >
            <Lightning size={15} weight="fill" />
            <span>{purchaseButtonLabel}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
