import { Search, X, Zap } from 'lucide-react';
import ToggleSwitch from '../../../../components/ui/ToggleSwitch';

export default function MenuCategoryTabs({
  categories,
  categoryCounts = {},
  selectedCategory,
  onSelectCategory,
  searchQuery = '',
  onSearchChange,
  vegOnly,
  onToggleVegOnly,
  quickServeOnly = false,
  onToggleQuickServe,
}) {
  return (
    <div className="space-y-3">
      {onSearchChange && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search dishes, coffee, snacks..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-9 py-2.5 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear dish search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Categories
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {onToggleQuickServe && (
            <button
              type="button"
              onClick={() => onToggleQuickServe(!quickServeOnly)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition border ${
                quickServeOnly
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Zap className="w-3 h-3" />
              Quick Serve
            </button>
          )}
          <ToggleSwitch checked={vegOnly} onChange={onToggleVegOnly} label="Veg Only" />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          const count = categoryCounts[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-brand text-white shadow-sm'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
              }`}
            >
              {cat === 'ALL' ? 'All' : cat}
              {count !== undefined ? ` (${count})` : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
