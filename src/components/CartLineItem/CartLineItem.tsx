import { Link } from 'react-router-dom';
import { Broadcast, Minus, Plus, X } from '@phosphor-icons/react';
import { formatCurrency } from '../../common/libs/formatter';
import type { CartItemDto } from '../../common/models/shopping';

export interface CartLineItemProps {
  item: CartItemDto;
  disabled?: boolean;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export function CartLineItem({ item, disabled, onQuantityChange, onRemove }: CartLineItemProps) {
  const { quantity, variant } = item;
  const product = {
    id: variant?.product?.id ?? '',
    name: variant?.product?.name ?? 'Sản phẩm không còn bán',
    imageUrl: variant?.product?.imageUrl,
    price: variant?.price ?? '0',
  };
  return (
    <article className="galaxy-glass flex flex-col gap-4 rounded-2xl p-4 transition-[border-color,transform] duration-150 hover:border-sky-300/35 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-16 w-16 shrink-0 rounded-xl bg-[#070d1f] object-cover sm:h-20 sm:w-20"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#070d1f] text-[#7c8eb5] sm:h-20 sm:w-20">
            <Broadcast size={24} weight="duotone" />
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <span className="font-mono text-[11px] font-bold uppercase text-sky-300">
            {variant?.name}
          </span>
          <Link
            to={`/products/${product.id}`}
            className="line-clamp-2 text-sm font-bold text-[#f1f5ff] transition-colors hover:text-sky-300 sm:text-base"
          >
            {product.name}
          </Link>
          <span className="font-mono text-sm tabular-nums text-[#9fb0d4]">
            {formatCurrency(product.price)}
          </span>
          {!item.isAvailable && (
            <span className="text-xs font-semibold text-rose-300">
              {item.availableQuantity > 0 ? `Chỉ còn ${item.availableQuantity}` : 'Hết hàng'}
            </span>
          )}
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-4 border-t border-sky-300/15 pt-3 sm:w-auto sm:border-t-0 sm:pt-0">
        <div className="flex items-center rounded-full border border-sky-300/20 bg-[#060b18]/80 p-1">
          <button
            type="button"
            onClick={() => onQuantityChange(quantity - 1)}
            disabled={disabled || quantity <= 1}
            aria-label={`Giảm số lượng ${product.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#d8e3ff] transition-colors hover:bg-white/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus size={12} weight="bold" />
          </button>
          <span className="w-8 text-center font-mono text-sm font-bold tabular-nums text-[#f1f5ff]">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => onQuantityChange(quantity + 1)}
            disabled={disabled || quantity >= item.availableQuantity}
            aria-label={`Tăng số lượng ${product.name}`}
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#d8e3ff] transition-colors hover:bg-white/10 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={12} weight="bold" />
          </button>
        </div>
        <strong className="text-right font-mono text-sm font-extrabold tabular-nums text-sky-300 sm:text-base">
          {formatCurrency(Number(product.price) * quantity)}
        </strong>
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Xóa ${product.name} khỏi giỏ hàng`}
          title="Xóa sản phẩm"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7c8eb5] transition-colors hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
        >
          <X size={16} weight="bold" />
        </button>
      </div>
    </article>
  );
}
