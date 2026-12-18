import { Link } from 'react-router-dom';
import { Broadcast, Users, X } from '@phosphor-icons/react';
import { formatCompactNumber, formatCurrency } from '../../common/libs/formatter';
import type { CartItemDto } from '../../common/models/shopping';

export interface CartLineItemProps {
  item: CartItemDto;
  disabled?: boolean;
  onRemove: () => void;
}

export function CartLineItem({ item, disabled, onRemove }: CartLineItemProps) {
  const previewImage = item.inventoryItem?.previewImages?.[0] ?? item.product?.imageUrl;
  const meta = item.inventoryItem?.publicMetadata;
  const productName = item.product?.name ?? 'Tài khoản TikTok';
  const unitPrice = item.price ?? '0';

  return (
    <article className="galaxy-glass flex flex-col gap-4 rounded-2xl p-4 transition-[border-color,transform] duration-150 hover:border-sky-300/35 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        {previewImage ? (
          <img
            src={previewImage}
            alt={productName}
            className="h-16 w-16 shrink-0 rounded-xl bg-[#070d1f] object-cover sm:h-20 sm:w-20"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#070d1f] text-[#7c8eb5] sm:h-20 sm:w-20">
            <Broadcast size={24} weight="duotone" />
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-bold uppercase text-sky-300">
              {meta?.niche || 'TikTok'}
            </span>
            {meta?.followerCount !== undefined && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9fb0d4]">
                <Users size={12} weight="bold" />
                {formatCompactNumber(meta.followerCount)}
              </span>
            )}
            {item.product?.warrantyDurationDays ? (
              <span className="text-[11px] text-emerald-300/90">
                BH {item.product.warrantyDurationDays} ngày
              </span>
            ) : null}
          </div>

          <Link
            to={`/products/${item.inventoryItemId}`}
            className="line-clamp-2 text-sm font-bold text-[#f1f5ff] transition-colors hover:text-sky-300 sm:text-base"
          >
            {productName}
          </Link>

          <span className="font-mono text-xs text-[#7c8eb5]">
            Mã tài khoản: {item.inventoryItemId.slice(0, 8)}
          </span>

          {!item.isPurchasable && (
            <span className="text-xs font-semibold text-rose-300">
              Đã hết / Ngừng bán
            </span>
          )}
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-4 border-t border-sky-300/15 pt-3 sm:w-auto sm:border-t-0 sm:pt-0">
        <strong className="text-right font-mono text-sm font-extrabold tabular-nums text-sky-300 sm:text-base">
          {formatCurrency(unitPrice)}
        </strong>
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={`Xóa ${productName} khỏi giỏ hàng`}
          title="Xóa tài khoản"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7c8eb5] transition-colors hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
        >
          <X size={16} weight="bold" />
        </button>
      </div>
    </article>
  );
}
