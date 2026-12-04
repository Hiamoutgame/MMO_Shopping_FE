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
        'w-full shrink-0 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xs lg:w-64',
        className
      )}
    >
      <div className="mb-4">
        <h2 className="text-base font-extrabold text-slate-900">Bộ lọc sàn kênh</h2>
        <p className="mt-0.5 text-xs text-slate-500">Tìm theo tên hoặc lọc theo danh mục</p>
      </div>

      <label className="relative mb-5 block">
        <span className="sr-only">Tìm kênh trong bộ lọc</span>
        <MagnifyingGlass
          size={16}
          weight="regular"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Tìm theo chủ đề, từ khóa..."
          className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white"
        />
      </label>

      <div className="space-y-1">
        <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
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
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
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
        className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
      >
        <ArrowCounterClockwise size={14} weight="bold" />
        <span>Đặt lại bộ lọc</span>
      </button>
    </aside>
  );
}
