import { Link } from 'react-router-dom';
import { Broadcast, ShoppingCart } from '@phosphor-icons/react';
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
  className?: string;
}

export function CatalogProductCard({
  product,
  categoryLabel,
  statusLabel,
  onAddToCart,
  className,
}: CatalogProductCardProps) {
  const isAvailable = product.status === 'online';

  return (
    <article
      className={cn(
        'card-interactive flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs hover:border-emerald-300 hover:shadow-md',
        className
      )}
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
          <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 bg-slate-100 text-slate-400">
            <Broadcast size={28} weight="duotone" />
            <span className="text-xs font-medium">Chưa có ảnh kênh</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              {categoryLabel}
            </span>
            <Chip status={product.status} className="px-2.5 py-0.5 text-[11px]">
              {statusLabel}
            </Chip>
          </div>

          <Link
            to={`/products/${product.id}`}
            className="line-clamp-2 min-h-[40px] text-sm font-bold leading-snug text-slate-900 transition-colors hover:text-emerald-700"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Giá bán</div>
            <div className="font-mono text-sm font-bold tabular-nums text-slate-900">
              {formatCurrency(product.price)}
            </div>
          </div>

          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => onAddToCart?.(product)}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-[transform,background-color,color] duration-150 ease-[var(--ease-out)] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.97]',
              isAvailable
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-100 text-slate-500'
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
