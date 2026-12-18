import { BellRing, CheckCircle2, Ban, Sparkles } from 'lucide-react';
import Button from '../../../components/ui/Button';
import DietIndicator from '../../../components/ui/DietIndicator';

export default function ReadyToServeList({ items, servingId, onMarkServed, onRequestCancelItem }) {
  if (!items.length) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
        No items waiting for pickup right now.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const isDirect = item.menuItem?.requiresKitchen === false;
        return (
          <div
            key={item.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-400/50 dark:border-emerald-500/30 p-3.5 flex items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[11px] font-bold">
                  {item.order?.session?.table?.tableCode ||
                    item.order?.session?.takeawayCode ||
                    'TAKEAWAY'}
                </span>
                <DietIndicator dietType={item.menuItem?.dietType} />
                <span className="text-xs font-bold">
                  {item.quantity}x {item.menuItem?.name}
                </span>
                {isDirect ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 font-medium">
                    <Sparkles className="w-2.5 h-2.5" /> Direct Serve
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 font-medium">
                    <BellRing className="w-2.5 h-2.5" /> Kitchen Ready
                  </span>
                )}
              </div>
              {item.menuVariant && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Variant: {item.menuVariant.name}
                </div>
              )}
              {item.addons?.length > 0 && (
                <div className="text-[11px] text-slate-500">
                  + {item.addons.map((a) => a.cafeAddon?.name).join(', ')}
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onRequestCancelItem(item)}
                title="Cancel item with PIN"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Ban className="w-4 h-4" />
              </button>
              <Button
                size="sm"
                loading={servingId === item.id}
                onClick={() => onMarkServed(item.id)}
              >
                <CheckCircle2 className="w-4 h-4 mr-1" /> Served
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
