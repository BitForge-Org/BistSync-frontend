import { Check, X, Clock, Sparkles } from 'lucide-react';
import Button from '../../../components/ui/Button';
import DietIndicator from '../../../components/ui/DietIndicator';

export default function PendingOrderCard({ order, busyId, onAccept, onReject }) {
  const isBusy = busyId === order.id;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-amber-400/70 dark:border-amber-500/40 p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-brand text-white text-xs font-bold">
            {order.session?.table?.tableCode ||
              order.session?.takeawayCode ||
              'TAKEAWAY'}
          </span>
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            {order.orderedByCustomer?.name || 'Guest'}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
          <Clock className="w-3 h-3" />
          {new Date(order.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {order.items.map((item) => {
          const addonsSum = (item.addons || []).reduce((s, a) => s + (a.unitPrice || 0), 0);
          const lineTotal = ((item.unitPrice || 0) + addonsSum) * item.quantity;
          return (
            <div key={item.id} className="py-2 flex items-start justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 flex-wrap font-semibold text-slate-900 dark:text-white">
                  <DietIndicator dietType={item.menuItem?.dietType} />
                  <span>
                    {item.quantity}x {item.menuItem?.name}
                  </span>
                  {item.menuVariant && (
                    <span className="font-normal text-slate-400">({item.menuVariant.name})</span>
                  )}
                  {item.menuItem?.requiresKitchen === false && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 text-[10px]">
                      <Sparkles className="w-2.5 h-2.5" /> Direct Serve
                    </span>
                  )}
                </div>
                {item.addons?.length > 0 && (
                  <div className="text-[11px] text-slate-500 pl-5">
                    + {item.addons.map((a) => a.cafeAddon?.name).join(', ')}
                  </div>
                )}
                {item.notes && (
                  <div className="text-[11px] italic text-amber-600 dark:text-amber-400 pl-5">
                    Note: &ldquo;{item.notes}&rdquo;
                  </div>
                )}
              </div>
              <span className="font-medium text-slate-700 dark:text-slate-300 shrink-0">
                ₹{lineTotal.toFixed(0)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isBusy}
          onClick={() => onReject(order)}
          className="border border-red-200 dark:border-red-900/50 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
        >
          <X className="w-4 h-4 mr-1" /> Reject
        </Button>
        <Button
          type="button"
          size="sm"
          loading={isBusy}
          onClick={() => onAccept(order)}
        >
          <Check className="w-4 h-4 mr-1" /> Accept Order
        </Button>
      </div>
    </div>
  );
}
