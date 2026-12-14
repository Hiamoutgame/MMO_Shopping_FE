import { cn } from '../../common/libs/cn';

export interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}

export function Pagination({ page, totalPages, onChange, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <nav className={cn('flex items-center justify-end gap-2', className)} aria-label="Phân trang">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className="h-8 rounded-full border border-sky-300/20 bg-[#0b1328]/80 px-3.5 text-xs font-bold text-[#b4c2e0] transition-colors hover:bg-[#142042] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
      >
        Trước
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onChange(p)}
          className={cn(
            'h-8 min-w-8 rounded-full border px-2.5 text-xs font-bold transition-colors cursor-pointer tabular-nums',
            p === page
              ? 'border-sky-400 bg-sky-500 text-slate-950'
              : 'border-sky-300/20 bg-[#0b1328]/80 text-[#b4c2e0] hover:bg-[#142042] hover:text-white'
          )}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className="h-8 rounded-full border border-sky-300/20 bg-[#0b1328]/80 px-3.5 text-xs font-bold text-[#b4c2e0] transition-colors hover:bg-[#142042] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
      >
        Sau
      </button>
    </nav>
  );
}
