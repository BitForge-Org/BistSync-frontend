import { ClipboardList, Receipt, UtensilsCrossed } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import SafeImage from '../../../components/ui/SafeImage';

export default function CustomerQrLayout({
  cafe,
  table,
  guestName,
  activeTab,
  onTabChange,
  orderCount = 0,
  billTotal = 0,
  children,
}) {

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <SafeImage
              src={cafe?.logoUrl}
              alt={cafe?.name || 'Cafe logo'}
              kind="cafe"
              className="h-10 w-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold truncate">
                {cafe?.name || 'Cafe Menu'}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Badge tone="brand">Table {table?.tableCode}</Badge>
                {guestName && <span className="truncate">Hi, {guestName}</span>}
              </div>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 shrink-0">
            <button
              type="button"
              onClick={() => onTabChange('menu')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'menu'
                  ? 'bg-brand text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <UtensilsCrossed className="h-3.5 w-3.5" />
              Menu
            </button>
            <button
              type="button"
              onClick={() => onTabChange('orders')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'orders'
                  ? 'bg-brand text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Orders
              {orderCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    activeTab === 'orders'
                      ? 'bg-white/20 text-white'
                      : 'bg-brand/15 text-brand'
                  }`}
                >
                  {orderCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('bill')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'bill'
                  ? 'bg-brand text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              Bill
              {Number(billTotal || 0) > 0 && (
                <span
                  className={`hidden sm:inline rounded-full px-1.5 py-0.5 text-[10px] leading-none ${
                    activeTab === 'bill'
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  ₹{Number(billTotal).toFixed(0)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 pb-28">{children}</main>
    </div>
  );
}
