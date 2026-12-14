import { Link } from 'react-router-dom';
import { Broadcast, Heart, ShoppingCart } from '@phosphor-icons/react';
import type { Product } from '../../common/models/product';
import { formatCurrency } from '../../common/libs/formatter';
import { cn } from '../../common/libs/cn';
import { Chip } from '../Chip/Chip';

export interface CatalogProductCardProps {
  product: Product;
  categoryLabel: string;
  visualInitial?: string;
  accentColor?: string;
  statusLabel: string;
  onAddToCart?: (product: Product) => void;
  isFavorite?: boolean;
  favoritePending?: boolean;
  onToggleFavorite?: (product: Product) => void;
  className?: string;
}

export function CatalogProductCard({
  product,
  categoryLabel,
  statusLabel,
  onAddToCart,
  isFavorite = false,
  favoritePending = false,
  onToggleFavorite,
  className,
}: CatalogProductCardProps) {
  const isAvailable = product.status === 'online';

  return (
    <article
      className={cn(
        'galaxy-glass card-interactive flex flex-col justify-between overflow-hidden rounded-2xl',
        className
      )}
    >
      <div className="relative overflow-hidden bg-[#070d1f]">
        <Link to={`/products/${product.id}`} className="block overflow-hidden bg-[#070d1f]">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="card-media-zoom aspect-[4/3] w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 bg-[#070d1f] text-[#7c8eb5]">
            <Broadcast size={28} weight="duotone" />
            <span className="text-xs font-medium">Chưa có ảnh kênh</span>
          </div>
        )}
        </Link>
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
              'absolute top-2.5 right-2.5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60',
              isFavorite
                ? 'border-rose-400/50 bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                : 'border-white/20 bg-[#070d1f]/80 text-[#cbd5e1] hover:border-rose-300/40 hover:text-rose-200'
            )}
          >
            <Heart size={18} weight={isFavorite ? 'fill' : 'regular'} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="rounded-full border border-sky-300/20 bg-sky-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#c7d7f9]">
              {categoryLabel}
            </span>
            <Chip status={product.status} className="px-2.5 py-0.5 text-[11px]">
              {statusLabel}
            </Chip>
          </div>

          <Link
            to={`/products/${product.id}`}
            className="line-clamp-2 min-h-[40px] text-sm font-bold leading-snug text-[#f1f5ff] transition-colors hover:text-sky-300"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-sky-300/15 pt-3">
          <div>
            <div className="text-[11px] font-medium text-[#7c8eb5]">Giá bán</div>
            <div className="font-mono text-sm font-bold tabular-nums text-sky-300">
              {formatCurrency(product.price)}
            </div>
          </div>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onAddToCart?.(product)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-[transform,background-color,color,box-shadow] duration-150 ease-[var(--ease-out)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.97]',
              isAvailable
                ? 'bg-gradient-to-r from-[#0ea5e9] to-[#2563eb] text-white shadow-[0_0_16px_rgba(14,165,233,0.28)] hover:brightness-110'
                : 'bg-white/10 text-[#7c8eb5]'
            )}
          >
            <ShoppingCart size={14} weight="bold" />
            <span>{isAvailable ? 'Thêm giỏ' : 'Hết hàng'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
