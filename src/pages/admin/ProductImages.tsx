import { useEffect, useRef, useState } from 'react';
import { UploadSimple, X } from '@phosphor-icons/react';

type Photo = File | string;

function Thumbnail({ photo, index }: { photo: Photo; index: number }) {
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (typeof photo === 'string' || !preview.current) return;
    const src = URL.createObjectURL(photo);
    preview.current.src = src;
    return () => URL.revokeObjectURL(src);
  }, [photo]);

  return <img ref={preview} src={typeof photo === 'string' ? photo : undefined}
    alt={`Ảnh sản phẩm ${index + 1}`} className="aspect-[4/3] w-full object-cover" />;
}

export function ProductImages({ original, draft, onChange, disabled }: {
  original: string[];
  draft: Photo[] | null;
  onChange: (photos: Photo[] | null) => void;
  disabled: boolean;
}) {
  const [error, setError] = useState('');
  const photos = draft ?? original;
  const without = (index: number) => photos.filter((_, i) => i !== index);

  return (
    <fieldset disabled={disabled} className="min-w-0 space-y-3 rounded-xl border border-dashed border-sky-300/30 bg-sky-400/5 p-3 text-xs md:col-span-2">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-sky-400/15 px-3 py-2 font-bold text-sky-200 focus-within:ring-2">
          <UploadSimple size={16} /> Thêm ảnh sản phẩm
          <input type="file" multiple className="sr-only" accept="image/jpeg,image/png,image/webp"
            onChange={event => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = '';
              const next = [...photos];
              const skipped: string[] = [];
              for (const file of files) {
                const duplicate = next.some(item => typeof item !== 'string' && item.name === file.name
                  && item.size === file.size && item.lastModified === file.lastModified);
                if (duplicate || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
                  || !file.size || file.size > 5 * 1024 * 1024) {
                  skipped.push(file.name);
                } else {
                  next.push(file);
                }
              }
              setError(skipped.length ? `Bỏ qua tệp trùng hoặc không hợp lệ: ${skipped.join(', ')}` : '');
              if (next.length > photos.length) onChange(next);
            }} />
        </label>
        <span aria-live="polite">{photos.length} ảnh</span>
        {draft && <button type="button" className="ml-auto underline" onClick={() => {
          setError('');
          onChange(null);
        }}>Hoàn tác tất cả</button>}
      </div>
      <p className="text-slate-400">Chọn nhiều ảnh JPG, PNG hoặc WebP · Tối đa 5 MB mỗi ảnh</p>
      {error && <p role="alert" className="break-words text-rose-300">{error}</p>}
      {photos.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo, index) => (
            <div key={typeof photo === 'string' ? photo : `file:${photo.name}:${photo.size}:${photo.lastModified}`}
              className="relative overflow-hidden rounded-lg bg-slate-950">
              <Thumbnail photo={photo} index={index} />
              <button type="button" aria-label={`Xóa ảnh ${index + 1}`} onClick={() => onChange(without(index))}
                className="absolute right-1 top-1 rounded-full bg-black/75 p-2 text-white hover:bg-rose-600">
                <X size={14} />
              </button>
              {index === 0 ? (
                <div className="bg-sky-400/20 py-2 text-center font-bold text-sky-200">Ảnh bìa</div>
              ) : (
                <button type="button" className="w-full py-2 text-slate-300 hover:bg-white/10"
                  onClick={() => onChange([photo, ...without(index)])}>Đặt làm bìa</button>
              )}
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
