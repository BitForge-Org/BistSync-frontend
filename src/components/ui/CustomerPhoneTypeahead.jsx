import { useEffect, useRef, useState } from 'react';
import { Phone, UserCheck, Wallet } from 'lucide-react';
import { poolApi } from '../../api/pool.api';

export default function CustomerPhoneTypeahead({
  label = 'Customer Mobile',
  phoneValue = '',
  onPhoneChange,
  onSelectCustomer,
  placeholder = 'Type mobile number or name & press Enter...',
  required = false,
  className = '',
}) {
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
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

  useEffect(() => {
    const q = String(phoneValue || '').trim();
    if (q.length < 2) {
      setResults([]);
      setOpen(false);
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const list = await poolApi.searchCustomers(q);
        if (cancelled) return;
        const items = Array.isArray(list) ? list : [];
        setResults(items);
        setHighlightedIdx(0);
        setOpen(items.length > 0);
      } catch {
        if (!cancelled) setResults([]);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [phoneValue]);

  const pickCustomer = (cust) => {
    onPhoneChange?.(cust.phone);
    onSelectCustomer?.(cust);
    setOpen(false);
  };

  const handleKeyDown = (e) => {
    if (!open || results.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target =
        results.find((r) => r.phone === String(phoneValue || '').trim()) ||
        results[highlightedIdx];
      if (target) pickCustomer(target);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={`relative w-full space-y-1 ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="relative">
        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="tel"
          required={required}
          inputMode="numeric"
          value={phoneValue}
          onFocus={() => results.length > 0 && setOpen(true)}
          onChange={(e) => onPhoneChange?.(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder-slate-400 transition focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
        />
      </div>

      {open && results.length > 0 && (
        <div className="absolute z-50 mt-1 w-full max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl py-1 text-xs">
          {results.map((cust, idx) => (
            <button
              key={cust.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                pickCustomer(cust);
              }}
              className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition ${
                idx === highlightedIdx
                  ? 'bg-amber-50 dark:bg-slate-800'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <div className="min-w-0">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                  <UserCheck className="w-3.5 h-3.5 text-brand shrink-0" />
                  <span className="truncate">{cust.name}</span>
                </div>
                <div className="font-mono text-[11px] text-slate-500">{cust.phone}</div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] shrink-0">
                <Wallet className="w-3 h-3" /> {cust.poolWalletMinutes}m
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
