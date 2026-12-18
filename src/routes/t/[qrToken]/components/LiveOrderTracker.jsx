import { Receipt } from 'lucide-react';
import Badge from '../../../../components/ui/Badge';
import Button from '../../../../components/ui/Button';

const STATUS_META = {
  PENDING_WAITER: { label: 'Awaiting Waiter', tone: 'warning' },
  QUEUED: { label: 'Queued in Kitchen', tone: 'neutral' },
  PREPARING: { label: 'Preparing', tone: 'warning' },
  READY: { label: 'Ready to Serve', tone: 'success' },
  SERVED: { label: 'Served', tone: 'info' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },
};

export default function LiveOrderTracker({ session, onOpenBill }) {
  if (!session) return null;

  const grandTotal = Number(session.grandTotal ?? session.runningFoodTotal ?? 0);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div>
          <div className="text-xs text-slate-500">Current Session Total</div>
          <div className="text-xl font-extrabold text-brand">₹{grandTotal.toFixed(2)}</div>
        </div>
        {onOpenBill && (
          <Button size="sm" onClick={onOpenBill}>
            <Receipt className="w-4 h-4 mr-1.5" /> View Bill
          </Button>
        )}
      </div>

      {!session.orders?.length ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center py-10 text-xs text-slate-500">
          No orders placed on this table yet. Switch to Menu to order!
        </div>
      ) : (
        <div className="space-y-3">
          {session.orders.map((order, idx) => (
            <div
              key={order.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2.5 shadow-sm"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold">
                  Order #{idx + 1}{' '}
                  {order.orderedByCustomer?.name && (
                    <span className="text-slate-400 font-normal">
                      by {order.orderedByCustomer.name}
                    </span>
                  )}
                </span>
                <span className="text-slate-400">
                  {new Date(order.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {order.items.map((item) => {
                  const statusKey =
                    order.status === 'CANCELLED'
                      ? 'CANCELLED'
                      : order.status === 'PENDING_WAITER'
                        ? 'PENDING_WAITER'
                        : item.kdsStatus;
                  const meta = STATUS_META[statusKey] || STATUS_META.QUEUED;
                  const addonsSum = (item.addons || []).reduce(
                    (s, a) => s + Number(a.unitPrice || 0),
                    0
                  );
                  const lineTotal =
                    (Number(item.unitPrice || 0) + addonsSum) * Number(item.quantity || 1);

                  return (
                    <div key={item.id} className="py-2 flex items-start justify-between gap-2">
                      <div className="text-xs min-w-0">
                        <div className="font-medium">
                          {item.quantity}x {item.menuItem?.name}
                          {item.menuVariant && (
                            <span className="text-slate-400"> ({item.menuVariant.name})</span>
                          )}
                        </div>
                        {item.addons?.length > 0 && (
                          <div className="text-[11px] text-slate-500">
                            + {item.addons.map((a) => a.cafeAddon?.name).join(', ')}
                          </div>
                        )}
                        {item.notes && (
                          <div className="text-[11px] italic text-slate-400">Note: {item.notes}</div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {statusKey !== 'CANCELLED' && (
                          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                            ₹{lineTotal.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
