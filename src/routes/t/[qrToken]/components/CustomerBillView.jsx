import { Clock, Disc, Receipt, Smartphone, Wallet } from 'lucide-react';
import Badge from '../../../../components/ui/Badge';
import Button from '../../../../components/ui/Button';

export default function CustomerBillView({ session, onBackToMenu }) {
  if (!session) return null;

  const orders = (session.orders || []).filter((o) => o.status !== 'CANCELLED');
  const poolLogs = session.poolLogs || [];
  const grandTotal = Number(session.grandTotal ?? session.runningFoodTotal ?? 0);
  const walletMins =
    session.customer?.poolWalletMinutes ?? session.primaryCustomer?.poolWalletMinutes;

  const hasPendingWaiterOrders = orders.some((o) => o.status === 'PENDING_WAITER');
  const hasActivePoolTimer = poolLogs.some((p) => !p.endTime);

  const billItems = [];
  for (const ord of orders) {
    for (const item of ord.items || []) {
      if (item.kdsStatus === 'CANCELLED') continue;
      const addonsSum = (item.addons || []).reduce(
        (sum, a) => sum + Number(a.unitPrice || 0),
        0
      );
      const lineTotal =
        (Number(item.unitPrice || 0) + addonsSum) * Number(item.quantity || 1);
      billItems.push({
        id: item.id,
        name: item.menuItem?.name || 'Item',
        variantName: item.menuVariant?.name || null,
        addons: item.addons || [],
        quantity: item.quantity,
        lineTotal,
        orderStatus: ord.status,
        kdsStatus: item.kdsStatus,
      });
    }
  }

  const hasAcceptedBillableItems = billItems.some((i) => i.orderStatus === 'ACCEPTED');
  const hasBilledPoolRuns = poolLogs.some(
    (p) => p.endTime && Number(p.billedAmount || 0) > 0
  );

  // Show UPI payment QR strictly when all orders are accepted (none Awaiting Waiter),
  // no pool timer is running, and there is a payable balance > 0.
  const canShowPaymentQr =
    !hasPendingWaiterOrders &&
    !hasActivePoolTimer &&
    (hasAcceptedBillableItems || hasBilledPoolRuns) &&
    grandTotal > 0 &&
    Boolean(session.upiUri);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm">
        {/* Bill Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-brand" />
              Table Bill
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {session.receiptNumber ? `Bill No: ${session.receiptNumber}` : 'Active Session'} ·
              Table {session.table?.tableCode}
            </div>
          </div>

          {typeof walletMins === 'number' && (
            <Badge tone="success">
              <Wallet className="w-3 h-3 mr-1" /> Wallet: {walletMins} mins
            </Badge>
          )}
        </div>

        {/* Itemized Food & Drinks */}
        {billItems.length === 0 && poolLogs.length === 0 ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-xs text-slate-500">No items ordered on this table yet.</p>
            {onBackToMenu && (
              <Button size="sm" variant="secondary" onClick={onBackToMenu}>
                Browse Menu
              </Button>
            )}
          </div>
        ) : (
          <>
            {billItems.length > 0 && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {billItems.map((item) => (
                  <div
                    key={item.id}
                    className="py-2 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {item.quantity}x {item.name}
                        {item.variantName && (
                          <span className="text-slate-400 font-normal">
                            {' '}
                            ({item.variantName})
                          </span>
                        )}
                      </div>
                      {item.addons.length > 0 && (
                        <div className="text-[11px] text-slate-500">
                          + {item.addons.map((a) => a.cafeAddon?.name).join(', ')}
                        </div>
                      )}
                      {item.orderStatus === 'PENDING_WAITER' && (
                        <span className="inline-block mt-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                          Awaiting waiter approval
                        </span>
                      )}
                    </div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                      ₹{item.lineTotal.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Pool Table Charges */}
            {poolLogs.length > 0 && (
              <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Disc className="w-3.5 h-3.5 text-emerald-500" /> Pool Table Charges
                </div>
                {poolLogs.map((log, idx) => {
                  const isActive = !log.endTime;
                  const mins = isActive
                    ? Math.max(
                        1,
                        Math.ceil(
                          Math.max(0, Date.now() - new Date(log.startTime).getTime()) / 60000
                        )
                      )
                    : log.actualMinsUsed || 0;
                  const isCoveredByWallet =
                    !isActive && log.billingMode === 'PREPAID' && Number(log.billedAmount || 0) === 0;
                  return (
                    <div
                      key={log.id}
                      className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                    >
                      <span>
                        Pool #{idx + 1} · {log.billingMode} ({mins}m{isActive ? ' active' : ''})
                      </span>
                      <span className="font-semibold">
                        {isCoveredByWallet
                          ? 'Covered by Prepaid Wallet'
                          : isActive
                            ? 'Live timer running'
                            : `₹${Number(log.billedAmount || 0).toFixed(2)}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Totals Breakdown */}
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Food &amp; Drinks Subtotal</span>
                <span>₹{Number(session.foodSubtotal || 0).toFixed(2)}</span>
              </div>
              {session.cafe?.gstEnabled && (
                <>
                  <div className="flex justify-between text-slate-500">
                    <span>CGST ({session.cafe.taxInclusive ? 'Incl.' : 'Excl.'})</span>
                    <span>₹{Number(session.cgstAmount || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>SGST ({session.cafe.taxInclusive ? 'Incl.' : 'Excl.'})</span>
                    <span>₹{Number(session.sgstAmount || 0).toFixed(2)}</span>
                  </div>
                </>
              )}
              {poolLogs.length > 0 && (
                <div className="flex justify-between text-slate-600 dark:text-slate-300 font-medium">
                  <span>Pool Table Total</span>
                  <span>₹{Number(session.poolTotal || 0).toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold pt-2 border-t border-slate-200 dark:border-slate-800">
                <span>Grand Total</span>
                <span className="text-brand">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* UPI Payment QR — only unlocked once accepted & ready to pay */}
            {canShowPaymentQr ? (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-center">
                {session.upiQrDataUrl && (
                  <img
                    src={session.upiQrDataUrl}
                    alt="UPI Payment QR"
                    className="w-40 h-40 mx-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-1.5"
                  />
                )}
                {session.receiptNumber && (
                  <p className="text-[11px] text-slate-500">
                    Bill No: <strong>{session.receiptNumber}</strong> (auto-added as UPI comment)
                  </p>
                )}
                <a
                  href={session.upiUri}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-brand text-white text-xs font-bold hover:opacity-90 transition"
                >
                  <Smartphone className="w-4 h-4" />
                  Pay Grand Total via UPI (₹{grandTotal.toFixed(2)})
                </a>
              </div>
            ) : (
              (hasPendingWaiterOrders || hasActivePoolTimer) && (
                <div className="mt-2 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {hasPendingWaiterOrders
                      ? 'Waiting for waiter confirmation — your UPI payment QR will appear here once your pending order is accepted.'
                      : 'Your pool table timer is still running — your final UPI payment QR will appear here once the Manager stops the timer.'}
                  </span>
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
