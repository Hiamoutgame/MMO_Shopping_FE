import { Link } from 'react-router-dom';
import { Broadcast, Minus, Plus, X } from '@phosphor-icons/react';
import { formatCurrency } from '../../common/libs/formatter';
import type { Product } from '../../common/models/product';

export interface CartLineItemProps {
  product: Product;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export function CartLineItem({ product, quantity, onQuantityChange, onRemove }: CartLineItemProps) {
  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-slate-300 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-16 w-16 shrink-0 rounded-xl bg-slate-100 object-cover sm:h-20 sm:w-20"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 sm:h-20 sm:w-20">
            <Broadcast size={24} weight="duotone" />
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-mono text-[11px] font-bold uppercase text-emerald-700">
            {product.category || 'TikTok'}
          </span>
          <Link
            to={`/products/${product.id}`}
            className="line-clamp-2 text-sm font-bold text-slate-900 transition-colors hover:text-emerald-700 sm:text-base"
          >
            {product.name}
          </Link>
          <span className="font-mono text-sm text-slate-500">{formatCurrency(product.price)}</span>
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:w-auto sm:border-t-0 sm:pt-0">
        <div className="flex items-center rounded-full border border-slate-200 bg-[#F8FAFC] p-1">
          <button
            type="button"
            onClick={() => onQuantityChange(quantity - 1)}
            aria-label={`Giảm số lượng ${product.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-200 cursor-pointer"
          >
            <Minus size={12} weight="bold" />
          </button>
          <span className="w-8 text-center font-mono text-sm font-bold text-slate-900">{quantity}</span>
          <button
            type="button"
            onClick={() => onQuantityChange(quantity + 1)}
            aria-label={`Tăng số lượng ${product.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-700 transition-colors hover:bg-slate-200 cursor-pointer"
          >
            <Plus size={12} weight="bold" />
          </button>
        </div>
        <strong className="text-right font-mono text-sm font-extrabold text-slate-900 sm:text-base">
          {formatCurrency(Number(product.price) * quantity)}
        </strong>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Xóa ${product.name} khỏi giỏ hàng`}
          title="Xóa sản phẩm"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
        >
          <X size={16} weight="bold" />
        </button>
      </div>
    </article>
  );
}
