import { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronDown, Plus, Check } from 'lucide-react';

export default function CategoryTypeahead({
  label = 'Category *',
  value,
  onChange,
  categories = [],
  placeholder = 'Type or select category (e.g., Beverages)...',
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = (value || '').trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.toLowerCase().includes(q));
  }, [categories, value]);

  const exactMatch = useMemo(
    () =>
      categories.some(
        (c) => c.trim().toLowerCase() === (value || '').trim().toLowerCase()
      ),
    [categories, value]
  );

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
        {label}
      </label>
      <div className="relative">
        <input
          type="text"
          required
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setOpen((o) => !o)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
      </div>

      {open && (filtered.length > 0 || (value && !exactMatch)) && (
        <div className="absolute z-40 mt-1 w-full max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1 text-xs">
          {filtered.map((cat) => {
            const isSelected = cat.toLowerCase() === (value || '').trim().toLowerCase();
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  onChange(cat);
                  setOpen(false);
                }}
                className="w-full px-3 py-2 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <span className="font-medium">{cat}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-brand" />}
              </button>
            );
          })}

          {value && value.trim() && !exactMatch && (
            <button
              type="button"
              onClick={() => {
                onChange(value.trim());
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-left flex items-center gap-1.5 text-brand font-semibold border-t border-slate-100 dark:border-slate-800 hover:bg-amber-50 dark:hover:bg-slate-800"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Use new category &ldquo;{value.trim()}&rdquo;</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
