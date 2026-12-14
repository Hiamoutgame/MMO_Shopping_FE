import { MagnifyingGlass, ArrowCounterClockwise } from '@phosphor-icons/react';
import { cn } from '../../common/libs/cn';

export interface CatalogFilterOption {
  key: string;
  label: string;
}

export interface ProductCatalogSidebarProps {
  categories: CatalogFilterOption[];
  selectedCategory: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onCategoryChange: (category: string) => void;
  onReset: () => void;
  className?: string;
}

export function ProductCatalogSidebar({
  categories,
  selectedCategory,
  searchValue,
  onSearchChange,
  onCategoryChange,
  onReset,
  className,
}: ProductCatalogSidebarProps) {
  return (
    <aside
      className={cn(
        'galaxy-glass w-full shrink-0 rounded-2xl p-5 text-[#f1f5ff] lg:w-64',
        className
      )}
    >
      <div className="mb-4">
        <h2 className="text-base font-extrabold text-[#f1f5ff]">Bộ lọc sàn kênh</h2>
        <p className="mt-0.5 text-xs text-[#9fb0d4]">Tìm theo tên hoặc lọc theo danh mục</p>
      </div>

      <label className="relative mb-5 block">
        <span className="sr-only">Tìm kênh trong bộ lọc</span>
        <MagnifyingGlass
          size={16}
          weight="regular"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#7c8eb5]"
        />
        <input
          type="search"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm theo chủ đề, từ khóa..."
          className="h-10 w-full rounded-xl border border-sky-300/20 bg-[#060b18]/80 pl-9 pr-3 text-sm text-[#f1f5ff] outline-none transition-[border-color,box-shadow] placeholder:text-[#7c8eb5] focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
        />
      </label>

      <div className="space-y-1">
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7c8eb5]">
          Danh mục
        </div>
        {categories.map((category) => {
          const isActive = selectedCategory === category.key;

          return (
            <button
              key={category.key}
              type="button"
              onClick={() => onCategoryChange(category.key)}
              className={cn(
                'flex h-9 w-full items-center justify-between rounded-xl px-3 text-left text-sm font-semibold transition-colors cursor-pointer',
                isActive
                  ? 'bg-sky-400/15 text-sky-300 border border-sky-400/25'
                  : 'text-[#b4c2e0] border border-transparent hover:bg-white/5 hover:text-white'
              )}
            >
              <span>{category.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-sky-300/20 bg-[#0b1328]/80 text-xs font-bold text-[#d8e3ff] transition-colors hover:bg-[#142042] hover:text-white cursor-pointer active:scale-[0.98]"
      >
        <ArrowCounterClockwise size={14} weight="bold" />
        <span>Đặt lại bộ lọc</span>
      </button>
    </aside>
  );
}
