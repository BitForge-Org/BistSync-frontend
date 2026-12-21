import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Printer,
  Receipt,
  Square,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';

export default function ManagerTopBarQuickView({
  floorTables = [],
  pendingOrders = [],
  pendingTopups = [],
  lowStockItems = [],
  canControlPool = false,
  onMarkItemServed,
  onAcceptOrder,
  onApproveTopup,
  onStopPool,
  onOpenCloseTable,
  onOpenPrintBill,
  onSelectTable,
  onOpenInventory,
}) {
  const [openPanel, setOpenPanel] = useState(null); // 'READY' | 'CLOSING' | 'RUNNING' | 'PENDING' | 'LOW_STOCK' | null
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [busyIds, setBusyIds] = useState({});
  const containerRef = useRef(null);

  const runBusyAction = async (key, fn) => {
    if (!fn || busyIds[key]) return;
    setBusyIds((prev) => ({ ...prev, [key]: true }));
    try {
      await fn();
    } finally {
      setBusyIds((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpenPanel(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);

  const { runningTables, closingSoonTables, readyItems, totalPendingCount } = useMemo(() => {
    const running = [];
    const closingSoon = [];
    const ready = [];

    for (const t of floorTables) {
      if (t.mergedIntoTableId || !t.openSession) continue;
      running.push(t);

      const session = t.openSession;
      const acceptedOrders = (session.orders || []).filter((o) => o.status === 'ACCEPTED');
      const pendingOrderCount = (session.orders || []).filter(
        (o) => o.status === 'PENDING_WAITER'
      ).length;

      let hasUnservedFood = false;
      for (const ord of acceptedOrders) {
        for (const item of ord.items || []) {
          if (item.kdsStatus === 'READY') {
            ready.push({
              ...item,
              tableCode: t.tableCode,
              sessionId: session.id,
            });
          }
          if (['QUEUED', 'PREPARING', 'READY'].includes(item.kdsStatus)) {
            hasUnservedFood = true;
          }
        }
      }

      const activePool = (session.poolLogs || []).find((p) => !p.endTime);
      let poolExpiringSoon = false;
      let poolRemainingMins = null;

      if (activePool && activePool.billingMode === 'PREPAID') {
        const elapsedMins = (nowTick - new Date(activePool.startTime).getTime()) / 60000;
        poolRemainingMins = Math.ceil(Number(activePool.allocatedMins || 0) - elapsedMins);
        if (poolRemainingMins <= 5) {
          poolExpiringSoon = true;
        }
      }

      if ((!hasUnservedFood && pendingOrderCount === 0 && !activePool) || poolExpiringSoon) {
        closingSoon.push({
          ...t,
          activePool,
          closingReason: poolExpiringSoon
            ? poolRemainingMins <= 0
              ? 'Pool Time Expired'
              : `Pool ${poolRemainingMins}m left`
            : 'All Served · Ready to Settle',
          canCloseNow: !hasUnservedFood && pendingOrderCount === 0 && !activePool,
        });
      }
    }

    return {
      runningTables: running,
      closingSoonTables: closingSoon,
      readyItems: ready,
      totalPendingCount: pendingOrders.length + pendingTopups.length,
    };
  }, [floorTables, pendingOrders, pendingTopups, nowTick]);

  const togglePanel = (key) => {
    setOpenPanel((prev) => (prev === key ? null : key));
  };

  return (
    <div ref={containerRef} className="relative flex flex-wrap items-center gap-1.5 sm:gap-2">
      {/* 1. Ready to Serve Pill */}
      <button
        type="button"
        onClick={() => togglePanel('READY')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
          readyItems.length > 0
            ? 'border-emerald-400 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 animate-pulse'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
        }`}
      >
        <Utensils className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Ready</span>
        <span className="px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900 text-[11px] leading-none">
          {readyItems.length}
        </span>
      </button>

      {/* 2. Closing Shortly / Ready to Settle Pill */}
      <button
        type="button"
        onClick={() => togglePanel('CLOSING')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition ${
          closingSoonTables.length > 0
            ? 'border-amber-400 bg-amber-500/15 text-amber-800 dark:text-amber-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
        }`}
      >
        <Clock className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Closing Soon</span>
        <span className="px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900 text-[11px] leading-none">
          {closingSoonTables.length}
        </span>
      </button>

      {/* 3. Running Tables Pill */}
      <button
        type="button"
        onClick={() => togglePanel('RUNNING')}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-sky-300/70 dark:border-sky-800 bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition"
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Running</span>
        <span className="px-1.5 py-0.5 rounded-full bg-white/80 dark:bg-slate-900 text-[11px] leading-none">
          {runningTables.length}
        </span>
      </button>

      {/* 4. Pending Approvals (Orders + Wallet Top-ups) */}
      {totalPendingCount > 0 && (
        <button
          type="button"
          onClick={() => togglePanel('PENDING')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-rose-400 bg-rose-500/15 text-rose-700 dark:text-rose-300"
        >
          <BellRing className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Approvals</span>
          <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] leading-none">
            {totalPendingCount}
          </span>
        </button>
      )}

      {/* 5. Low Stock / Out of Stock Inventory Pill */}
      {lowStockItems.length > 0 && (
        <button
          type="button"
          onClick={() => togglePanel('LOW_STOCK')}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-amber-400 bg-amber-500/15 text-amber-800 dark:text-amber-300"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Low Stock</span>
          <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[11px] leading-none">
            {lowStockItems.length}
          </span>
        </button>
      )}

      {/* Dropdown Quick-Action Drawer */}
      {openPanel && (
        <div className="fixed inset-x-3 top-28 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2 sm:w-[420px] max-h-[75vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-3.5 z-50 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              {openPanel === 'READY' && `Orders Ready to Serve (${readyItems.length})`}
              {openPanel === 'CLOSING' && `Closing Shortly / Settle (${closingSoonTables.length})`}
              {openPanel === 'RUNNING' && `Active Running Tables (${runningTables.length})`}
              {openPanel === 'PENDING' && `Pending Approvals (${totalPendingCount})`}
              {openPanel === 'LOW_STOCK' && `Low Stock Ingredients (${lowStockItems.length})`}
            </span>
            <button
              type="button"
              onClick={() => setOpenPanel(null)}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* PANEL 1: READY TO SERVE */}
          {openPanel === 'READY' && (
            <div className="space-y-2">
              {readyItems.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No dishes waiting on the pass right now.
                </p>
              ) : (
                readyItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold mr-2">
                        {item.tableCode}
                      </span>
                      <span className="font-bold">
                        {item.quantity}x {item.menuItem?.name}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      disabled={Boolean(busyIds[`serve:${item.id}`])}
                      onClick={() => runBusyAction(`serve:${item.id}`, () => onMarkItemServed?.(item.id))}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />{' '}
                      {busyIds[`serve:${item.id}`] ? 'Saving...' : 'Served'}
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* PANEL 2: CLOSING SHORTLY / READY TO SETTLE */}
          {openPanel === 'CLOSING' && (
            <div className="space-y-2">
              {closingSoonTables.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No tables closing right now.
                </p>
              ) : (
                closingSoonTables.map((t) => {
                  const guestName =
                    t.openSession?.customer?.name ||
                    t.openSession?.primaryCustomer?.name ||
                    'Walk-in Guest';
                  return (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm">
                          {t.tableCode}{' '}
                          <span className="text-xs font-normal text-slate-500">· {guestName}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                          {t.closingReason} · ₹
                          {Number(
                            t.openSession?.grandTotal ?? t.openSession?.runningFoodTotal ?? 0
                          ).toFixed(0)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setOpenPanel(null);
                            onOpenPrintBill?.(t.openSession.id);
                          }}
                          title="Print Bill"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Button>
                        {t.activePool && canControlPool && onStopPool && (
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={Boolean(busyIds[`stop:${t.activePool.id}`])}
                            onClick={() =>
                              runBusyAction(`stop:${t.activePool.id}`, () => onStopPool(t.activePool))
                            }
                            title="Stop Pool Timer"
                          >
                            <Square className="w-3 h-3 mr-1 fill-current" />{' '}
                            {busyIds[`stop:${t.activePool.id}`] ? 'Stopping...' : 'Stop'}
                          </Button>
                        )}
                        {t.canCloseNow && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setOpenPanel(null);
                              onOpenCloseTable?.({
                                sessionId: t.openSession.id,
                                tableLabel: `Table ${t.tableCode}`,
                                guestName,
                              });
                            }}
                          >
                            <Receipt className="w-3.5 h-3.5 mr-1" /> Settle
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* PANEL 3: RUNNING TABLES */}
          {openPanel === 'RUNNING' && (
            <div className="space-y-2">
              {runningTables.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  All tables are currently free.
                </p>
              ) : (
                runningTables.map((t) => {
                  const guestName =
                    t.openSession?.customer?.name ||
                    t.openSession?.primaryCustomer?.name ||
                    'Walk-in Guest';
                  return (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold flex items-center gap-1.5">
                          <span>{t.tableCode}</span>
                          <Badge tone={t.type === 'POOL' ? 'success' : 'neutral'}>
                            {t.type}
                          </Badge>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {guestName} · Running: ₹
                          {Number(
                            t.openSession?.grandTotal ?? t.openSession?.runningFoodTotal ?? 0
                          ).toFixed(0)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setOpenPanel(null);
                          onSelectTable?.(t);
                        }}
                      >
                        Jump to Table
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* PANEL 4: PENDING ORDERS & WALLET TOP-UPS */}
          {openPanel === 'PENDING' && (
            <div className="space-y-2">
              {pendingTopups.map((tx) => (
                <div
                  key={tx.id}
                  className="p-2.5 rounded-xl border border-amber-300 bg-amber-50/40 dark:bg-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold flex items-center gap-1">
                      <Wallet className="w-3.5 h-3.5 text-emerald-500" />
                      Wallet +{tx.minutes}m (₹{tx.amountPaid})
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {tx.customer?.name} · {tx.paymentMethod}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={Boolean(busyIds[`topup:${tx.id}`])}
                    onClick={() => runBusyAction(`topup:${tx.id}`, () => onApproveTopup?.(tx.id))}
                  >
                    {busyIds[`topup:${tx.id}`] ? 'Crediting...' : 'Credit'}
                  </Button>
                </div>
              ))}

              {pendingOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-2.5 rounded-xl border border-rose-300 bg-rose-50/40 dark:bg-slate-800 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold">
                      {ord.session?.table?.tableCode || ord.session?.takeawayCode || 'Order'} ·{' '}
                      {ord.items?.length || 0} item(s)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      By {ord.orderedByCustomer?.name || 'Guest'}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    disabled={Boolean(busyIds[`accept:${ord.id}`])}
                    onClick={() => runBusyAction(`accept:${ord.id}`, () => onAcceptOrder?.(ord))}
                  >
                    {busyIds[`accept:${ord.id}`] ? 'Accepting...' : 'Accept'}
                  </Button>
                </div>
              ))}
            </div>
          )}

          {/* PANEL 5: LOW STOCK RAW MATERIALS */}
          {openPanel === 'LOW_STOCK' && (
            <div className="space-y-2">
              {lowStockItems.map((item) => (
                <div
                  key={item.id}
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                    item.isOutOfStock
                      ? 'border-red-300 bg-red-50/50 dark:border-red-900/50 dark:bg-red-950/30'
                      : 'border-amber-300 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{item.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {Number(item.currentStock).toFixed(0)} {item.unit} left · Alert at{' '}
                      {Number(item.lowStockThreshold).toFixed(0)} {item.unit}
                    </div>
                  </div>
                  <Badge tone={item.isOutOfStock ? 'danger' : 'warning'}>
                    {item.isOutOfStock ? 'OUT OF STOCK' : 'LOW'}
                  </Badge>
                </div>
              ))}
              <Button
                size="sm"
                className="w-full"
                onClick={() => {
                  setOpenPanel(null);
                  onOpenInventory?.();
                }}
              >
                Open Inventory & Stock
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
