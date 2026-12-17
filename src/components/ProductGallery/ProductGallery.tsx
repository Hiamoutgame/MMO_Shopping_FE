import { useState } from 'react';
import { DeviceMobile, Image as ImageIcon } from '@phosphor-icons/react';
import { cn } from '../../common/libs/cn';

export interface ProductGalleryProps {
  urls: string[];
  name: string;
  emptyLabel?: string;
  className?: string;
}

export function ProductGallery({
  urls,
  name,
  emptyLabel = 'Ảnh chi tiết kênh',
  className,
}: ProductGalleryProps) {
  const [selected, setSelected] = useState(0);
  const active = selected < urls.length ? selected : 0;

  if (!urls.length) {
    return (
      <div className={cn('flex flex-col gap-3', className)}>
        <div className="galaxy-glass flex aspect-[4/5] w-full flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#0b1224]/90 text-[#7c8eb5]">
          <DeviceMobile size={44} weight="duotone" className="text-[#9fb0d4]" />
          <span className="text-sm font-medium text-[#b4c2e0]">{emptyLabel}</span>
        </div>
        <div className="flex gap-2.5">
          {[0, 1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="flex aspect-square flex-1 items-center justify-center rounded-xl border border-white/10 bg-[#0b1224]/70 text-[#566079]"
            >
              <ImageIcon size={20} weight="regular" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="galaxy-glass overflow-hidden rounded-2xl bg-[#070d1f]">
        <img
          src={urls[active]}
          alt={`${name} · Ảnh ${active + 1} / ${urls.length}`}
          className="aspect-[4/5] w-full object-contain bg-black/25"
        />
      </div>

      {urls.length > 1 && (
        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {urls.map((url, index) => (
            <button
              type="button"
              key={`${url}-${index}`}
              aria-label={`Xem ảnh ${index + 1}`}
              aria-pressed={active === index}
              onClick={() => setSelected(index)}
              className={cn(
                'h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-[#0b1224] transition-all',
                active === index
                  ? 'border-amber-400 opacity-100 shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                  : 'border-white/10 opacity-65 hover:border-white/30 hover:opacity-100'
              )}
            >
              <img
                src={url}
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
