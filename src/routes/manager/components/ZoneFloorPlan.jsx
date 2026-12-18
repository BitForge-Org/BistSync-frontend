import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  Ban,
  Check,
  Clock,
  Disc,
  Edit3,
  GitMerge,
  Lock,
  MapPin,
  Plus,
  Printer,
  Receipt,
  Search,
  ShoppingBag,
  Split,
  Users,
} from 'lucide-react';
import { ordersApi } from '../../../api/orders.api';
import { useAuth } from '../../../contexts/AuthContext';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';
import PoolTimerBanner from './PoolTimerBanner';

const KDS_STATUS_BADGE = {
  PENDING_WAITER: { label: 'Awaiting Waiter', cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300' },
  QUEUED: { label: 'Queued', cls: 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200' },
  PREPARING: { label: 'Preparing', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  READY: { label: 'Ready', cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  SERVED: { label: 'Served', cls: 'bg-emerald-600/20 text-emerald-800 dark:text-emerald-200' },
};

function renderItemStatusPill(orderStatus, itemStatus) {
  const key = orderStatus === 'PENDING_WAITER' ? 'PENDING_WAITER' : itemStatus;
  const meta = KDS_STATUS_BADGE[key] || {
    label: key,
    cls: 'bg-slate-200 text-slate-600',
  };
  return (
    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold ${meta.cls}`}>
      {meta.label}
    </span>
  );
}

export default function ZoneFloorPlan({
  tables,
  zones = [],
  takeawaySessions = [],
  servingItemId = '',
  canControlPool = false,
  stoppingPoolId = '',
  onMarkServed,
  onOpenMerge,
  onOpenSplit,
  onOpenTransfer,
  onOpenAddOrder,
  onOpenEditOrder,
  onOpenCloseTable,
  onRequestCancelOrder,
  onOpenTakeaway,
  onStartPool,
  onStopPool,
  onPrintBill,
}) {
  const { cafe } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedZone, setSelectedZone] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [railSearch, setRailSearch] = useState('');
  const [railFilter, setRailFilter] = useState('ALL'); // ALL | OCCUPIED | AVAILABLE | POOL | CLOSING
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [unlockingGeoId, setUnlockingGeoId] = useState('');
  const [localGeoUnlockMap, setLocalGeoUnlockMap] = useState({});

  const handleUnlockGeofence = async (tableId) => {
    setUnlockingGeoId(tableId);
    try {
      const updated = await ordersApi.unlockTableGeofence(tableId);
      setLocalGeoUnlockMap((prev) => ({ ...prev, [tableId]: updated.geofenceBypassUntil }));
    } catch {
      // Handled silently on card
    } finally {
      setUnlockingGeoId('');
    }
  };

  useEffect(() => {
    const id = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const formatSeatedDuration = (openedAt) => {
    if (!openedAt) return null;
    const mins = Math.max(0, Math.floor((nowTick - new Date(openedAt).getTime()) / 60000));
    if (mins < 60) return `Seated ${mins}m`;
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `Seated ${hrs}h ${rem}m` : `Seated ${hrs}h`;
  };

  const zoneOptions = useMemo(() => {
    const ordered = [];
    const seen = new Set();
    for (const z of zones) {
      if (z?.name && z.isActive !== false && !seen.has(z.name)) {
        seen.add(z.name);
        ordered.push(z.name);
      }
    }
    for (const t of tables) {
      const name = t.zoneRef?.name || t.zone || 'Main Floor';
      if (!seen.has(name)) {
        seen.add(name);
        ordered.push(name);
      }
    }
    return ordered;
  }, [zones, tables]);

  const visibleTables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tables.filter((t) => {
      const tableZone = t.zoneRef?.name || t.zone || 'Main Floor';
      const isMergedChild = Boolean(t.mergedIntoTableId);
      const isOccupied = t.state !== 'FREE' || Boolean(t.openSession);

      if (selectedZone !== 'ALL' && tableZone !== selectedZone) return false;
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (stateFilter === 'AVAILABLE' && (isOccupied || isMergedChild)) return false;
      if (stateFilter === 'OCCUPIED' && (!isOccupied || isMergedChild)) return false;
      if (stateFilter === 'MERGED' && !isMergedChild && !(t.mergedChildTables?.length > 0)) {
        return false;
      }

      if (q) {
        const guestName = t.openSession?.primaryCustomer?.name || '';
        const guestPhone = t.openSession?.primaryCustomer?.phone || '';
        const hay = `${t.tableCode} ${tableZone} ${guestName} ${guestPhone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tables, search, selectedZone, typeFilter, stateFilter]);

  const railStats = useMemo(() => {
    const unmerged = tables.filter((t) => !t.mergedIntoTableId);
    const isClosingSoon = (t) => {
      if (!t.openSession) return false;
      const orders = t.openSession.orders || [];
      const activeItems = orders.flatMap((o) =>
        (o.items || []).filter((i) => i.kdsStatus !== 'CANCELLED')
      );
      const hasPendingOrCooking =
        orders.some((o) => o.status === 'PENDING_WAITER') ||
        activeItems.some((i) => ['QUEUED', 'PREPARING', 'READY'].includes(i.kdsStatus));
      const activePool = (t.openSession.poolLogs || []).find((p) => !p.endTime);
      return !hasPendingOrCooking && !activePool;
    };

    const q = railSearch.trim().toLowerCase();
    const list = unmerged.filter((t) => {
      const occ = t.state !== 'FREE' || Boolean(t.openSession);
      if (railFilter === 'OCCUPIED' && !occ) return false;
      if (railFilter === 'AVAILABLE' && occ) return false;
      if (railFilter === 'POOL' && t.type !== 'POOL') return false;
      if (railFilter === 'CLOSING' && !isClosingSoon(t)) return false;

      if (q) {
        const gName = t.openSession?.primaryCustomer?.name || '';
        const gPhone = t.openSession?.primaryCustomer?.phone || '';
        const hay = `${t.tableCode} ${gName} ${gPhone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return {
      list,
      counts: {
        ALL: unmerged.length,
        OCCUPIED: unmerged.filter((t) => t.state !== 'FREE' || Boolean(t.openSession)).length,
        AVAILABLE: unmerged.filter((t) => t.state === 'FREE' && !t.openSession).length,
        POOL: unmerged.filter((t) => t.type === 'POOL').length,
        CLOSING: unmerged.filter(isClosingSoon).length,
      },
    };
  }, [tables, railSearch, railFilter]);

  return (
    <div className="flex flex-col xl:flex-row gap-4 items-start">
      {/* LEFT LIVE TABLE & ORDER QUEUE RAIL */}
      <aside className="w-full xl:w-80 shrink-0 xl:sticky xl:top-20 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Live Table Queue
            </h3>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              1-tap order switch
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={railSearch}
              onChange={(e) => setRailSearch(e.target.value)}
              placeholder="Table code or guest phone..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F6F9] dark:bg-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-brand"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'OCCUPIED', label: 'Occupied' },
              { id: 'AVAILABLE', label: 'Available' },
              { id: 'POOL', label: 'Pool' },
              { id: 'CLOSING', label: 'Closing' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setRailFilter(pill.id)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition border ${
                  railFilter === pill.id
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {pill.label} ({railStats.counts[pill.id]})
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-[420px] xl:max-h-[calc(100vh-290px)] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {railStats.list.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No tables match this queue filter.
            </div>
          ) : (
            railStats.list.map((t) => {
              const occ = t.state !== 'FREE' || Boolean(t.openSession);
              const poolActive =
                t.type === 'POOL' && (t.openSession?.poolLogs || []).some((p) => !p.endTime);
              const itemCount = (t.openSession?.orders || []).reduce(
                (sum, ord) =>
                  sum + (ord.items || []).filter((i) => i.kdsStatus !== 'CANCELLED').length,
                0
              );
              const runningTotal = Number(
                t.openSession?.grandTotal ?? t.openSession?.runningFoodTotal ?? 0
              );

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    onOpenAddOrder
                      ? onOpenAddOrder(t)
                      : document
                          .getElementById(`floor-table-${t.id}`)
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                  className="w-full px-3 py-2.5 text-left hover:bg-[#F4F6F9] dark:hover:bg-slate-800/60 transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-xs text-slate-900 dark:text-white">
                        {t.tableCode}
                      </span>
                      <Badge tone={poolActive ? 'indigo' : occ ? 'coral' : 'teal'}>
                        {poolActive ? 'Pool Active' : occ ? 'Occupied' : 'Available'}
                      </Badge>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {occ
                        ? `${t.openSession?.primaryCustomer?.name || 'Guest'} · ${t.openSession?.primaryCustomer?.phone || ''}`
                        : `${t.zoneRef?.name || t.zone || 'Main Floor'} · ${t.seatingCapacity || 4} seats`}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {occ ? (
                      <>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          ₹{runningTotal.toFixed(0)}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{itemCount} item(s)</div>
                      </>
                    ) : (
                      <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                        + Order
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* CENTER INTERACTIVE FLOOR PLAN & TAKEAWAYS */}
      <div className="flex-1 min-w-0 w-full space-y-4">
      {/* Zone Quick Pills + Merge & Takeaway Triggers */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {['ALL', ...zoneOptions].map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => setSelectedZone(zone)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                selectedZone === zone
                  ? 'bg-brand text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              {zone === 'ALL' ? `All Zones (${tables.length})` : zone}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => onOpenMerge(null)}>
            <GitMerge className="w-4 h-4" /> Merge Tables
          </Button>
          {onOpenTakeaway && (
            <Button size="sm" onClick={onOpenTakeaway}>
              <ShoppingBag className="w-4 h-4" /> New Takeaway
            </Button>
          )}
        </div>
      </div>

      {/* Global Search & Multi-Criteria Filters */}
      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search by table code, zone, or guest name/phone..."
        filters={[
          {
            label: 'Zone',
            value: selectedZone,
            onChange: setSelectedZone,
            options: [
              { label: 'All Zones', value: 'ALL' },
              ...zoneOptions.map((z) => ({ label: z, value: z })),
            ],
          },
          {
            label: 'Type',
            value: typeFilter,
            onChange: setTypeFilter,
            options: [
              { label: 'All Types', value: 'ALL' },
              { label: 'Regular Tables', value: 'REGULAR' },
              { label: 'Pool Tables', value: 'POOL' },
            ],
          },
          {
            label: 'Occupancy',
            value: stateFilter,
            onChange: setStateFilter,
            options: [
              { label: 'All States', value: 'ALL' },
              { label: 'Available', value: 'AVAILABLE' },
              { label: 'Occupied', value: 'OCCUPIED' },
              { label: 'Merged', value: 'MERGED' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setSelectedZone('ALL');
          setTypeFilter('ALL');
          setStateFilter('ALL');
        }}
      />

      {/* Physical Table Grid */}
      {visibleTables.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-xs text-slate-500">
          No tables match your current search/filter criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleTables.map((table) => {
            const isMergedChild = Boolean(table.mergedIntoTableId);
            const mergedChildren = table.mergedChildTables || [];
            const totalSeats =
              (table.seatingCapacity || 4) +
              mergedChildren.reduce((sum, c) => sum + (c.seatingCapacity || 0), 0);
            const isOccupied = table.state !== 'FREE';
            const isPool = table.type === 'POOL';
            const isPlanLocked = Boolean(table.planLocked);
            const effectiveGeoBypassUntil = localGeoUnlockMap[table.id] || table.geofenceBypassUntil;
            const geoBypassActive =
              Boolean(effectiveGeoBypassUntil) &&
              new Date(effectiveGeoBypassUntil).getTime() > nowTick;
            const tableZone = table.zoneRef?.name || table.zone || 'Main Floor';
            const activePoolLog = isPool
              ? (table.openSession?.poolLogs || []).find((p) => !p.endTime)
              : null;

            return (
              <div
                id={`floor-table-${table.id}`}
                key={table.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between space-y-3 transition ${
                  isPlanLocked
                    ? 'border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-900/60 opacity-75'
                    : isMergedChild
                      ? 'border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 opacity-75'
                      : activePoolLog
                        ? 'border-indigo-300 dark:border-indigo-800 bg-white dark:bg-slate-900 shadow-sm'
                        : isOccupied
                          ? 'border-orange-300 dark:border-orange-800 bg-white dark:bg-slate-900 shadow-sm'
                          : 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-300'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 font-extrabold text-base flex-wrap">
                        {isPool && <Disc className="w-4 h-4 text-indigo-500" />}
                        <span>{table.tableCode}</span>
                        {mergedChildren.length > 0 && (
                          <span className="text-xs font-semibold text-brand">
                            + {mergedChildren.map((c) => c.tableCode).join(', ')}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 flex-wrap">
                        <span>{tableZone}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-medium">
                          <Users className="w-3 h-3" /> {totalSeats} Seats
                        </span>
                        {table.openSession &&
                          formatSeatedDuration(
                            table.openSession.openedAt || table.openSession.createdAt
                          ) && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 rounded-full bg-orange-100/80 dark:bg-orange-950/50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700 dark:text-orange-300">
                                <Clock className="w-2.5 h-2.5" />
                                {formatSeatedDuration(
                                  table.openSession.openedAt || table.openSession.createdAt
                                )}
                              </span>
                            </>
                          )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <Badge
                        tone={
                          isPlanLocked
                            ? 'neutral'
                            : isMergedChild
                              ? 'neutral'
                              : table.state === 'FREE'
                                ? 'teal'
                                : activePoolLog
                                  ? 'indigo'
                                  : 'coral'
                        }
                      >
                        {isPlanLocked ? (
                          <span className="inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Plan Locked
                          </span>
                        ) : isMergedChild ? (
                          'Merged'
                        ) : table.state === 'FREE' ? (
                          'Available'
                        ) : isPool ? (
                          'Pool Active'
                        ) : (
                          'Occupied'
                        )}
                      </Badge>
                      {table.openSession && (
                        <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                          ₹{Number(table.openSession.runningTotal ?? table.openSession.runningFoodTotal ?? 0).toFixed(0)}
                        </span>
                      )}
                    </div>
                  </div>

                  {table.openSession ? (
                    <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-slate-800/70 text-xs space-y-2">
                      <div className="font-semibold text-slate-900 dark:text-white flex items-center justify-between gap-1">
                        <span className="truncate">
                          Guest: {table.openSession.primaryCustomer?.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {typeof table.openSession.primaryCustomer?.poolWalletMinutes === 'number' && (
                            <span className="rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 text-[10px] font-bold">
                              Wallet: {table.openSession.primaryCustomer.poolWalletMinutes}m
                            </span>
                          )}
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-normal">
                            {table.openSession.primaryCustomer?.phone}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 max-h-52 overflow-y-auto pr-0.5">
                        {(table.openSession.orders || []).map((ord) => {
                          const activeOrderItems = (ord.items || []).filter(
                            (i) => i.kdsStatus !== 'CANCELLED'
                          );
                          return (
                            <div
                              key={ord.id}
                              className="pt-1.5 border-t border-amber-200/60 dark:border-slate-700 space-y-1.5"
                            >
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span className="font-semibold">
                                  Order #{ord.id.slice(0, 5)}
                                </span>
                                {ord.status !== 'CANCELLED' && (
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => onOpenEditOrder(ord, table.tableCode)}
                                      className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-700 dark:text-slate-200 hover:border-brand"
                                    >
                                      <Edit3 className="w-3 h-3 inline mr-0.5" /> Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onRequestCancelOrder(ord)}
                                      title="Cancel with PIN"
                                      className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                                    >
                                      <Ban className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="space-y-1">
                                {activeOrderItems.map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex items-start justify-between gap-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 px-2 py-1 text-[11px]"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-medium text-slate-800 dark:text-slate-100 leading-snug">
                                        {item.quantity}x {item.menuItem?.name || 'Item'}
                                        {item.menuVariant?.name ? ` (${item.menuVariant.name})` : ''}
                                      </div>
                                      {item.addons?.length > 0 && (
                                        <div className="text-[10px] text-slate-500 truncate">
                                          + {item.addons.map((a) => a.cafeAddon?.name).filter(Boolean).join(', ')}
                                        </div>
                                      )}
                                      {item.notes && (
                                        <div className="text-[10px] text-amber-600 dark:text-amber-400 truncate">
                                          Note: {item.notes}
                                        </div>
                                      )}
                                    </div>

                                    <div className="flex flex-col items-end gap-1 shrink-0">
                                      {renderItemStatusPill(ord.status, item.kdsStatus)}
                                      {ord.status === 'ACCEPTED' &&
                                        item.kdsStatus === 'READY' &&
                                        onMarkServed && (
                                          <button
                                            type="button"
                                            disabled={servingItemId === item.id}
                                            onClick={() => onMarkServed(item.id)}
                                            className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                          >
                                            <Check className="w-2.5 h-2.5" />
                                            {servingItemId === item.id ? '...' : 'Serve'}
                                          </button>
                                        )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {isPool && (
                        <div className="pt-1">
                          {activePoolLog ? (
                            <PoolTimerBanner
                              poolLog={activePoolLog}
                              hourlyRate={table.hourlyRate}
                              guestName={table.openSession?.primaryCustomer?.name}
                              canControl={canControlPool}
                              onStop={onStopPool}
                              stopping={stoppingPoolId === activePoolLog.id}
                              compact
                            />
                          ) : (
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5">
                                <Clock className="w-2.5 h-2.5" /> Pool ₹{table.hourlyRate}/hr
                              </span>
                              {!canControlPool && (
                                <span className="inline-flex items-center gap-1 rounded bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5">
                                  Manager controls timer
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isMergedChild
                        ? 'Combined into primary table'
                        : isPool
                          ? `Pool Table · ₹${table.hourlyRate}/hr`
                          : 'Ready for walk-in or QR scan'}
                    </p>
                  )}
                </div>

                {!isMergedChild && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {!isPlanLocked && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {onOpenAddOrder && (
                          <button
                            type="button"
                            onClick={() => onOpenAddOrder(table)}
                            className="flex-1 py-1.5 px-2 rounded-xl bg-brand text-white text-xs font-semibold hover:opacity-90 flex items-center justify-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Order
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenMerge(table)}
                          className="flex-1 py-1.5 px-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1"
                        >
                          <GitMerge className="w-3.5 h-3.5" /> Merge
                        </button>
                        {table.openSession && onOpenTransfer && (
                          <button
                            type="button"
                            onClick={() => onOpenTransfer(table)}
                            className="flex-1 py-1.5 px-2 rounded-xl border border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-xs font-medium hover:bg-sky-50 dark:hover:bg-sky-950/30 flex items-center justify-center gap-1"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> Transfer
                          </button>
                        )}
                        {mergedChildren.length > 0 && (
                          <button
                            type="button"
                            onClick={() => onOpenSplit(table)}
                            className="flex-1 py-1.5 px-2 rounded-xl border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 text-xs font-medium hover:bg-amber-50 dark:hover:bg-amber-950/30 flex items-center justify-center gap-1"
                          >
                            <Split className="w-3.5 h-3.5" /> Split
                          </button>
                        )}
                      </div>
                    )}

                    {!isPlanLocked && cafe?.requireQrGeofence && (
                      <button
                        type="button"
                        disabled={unlockingGeoId === table.id}
                        onClick={() => handleUnlockGeofence(table.id)}
                        className={`w-full py-1 px-2.5 rounded-xl border text-[11px] font-semibold transition flex items-center justify-center gap-1.5 ${
                          geoBypassActive
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                            : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300'
                        }`}
                      >
                        <MapPin className="w-3 h-3" />
                        {unlockingGeoId === table.id
                          ? 'Unlocking GPS...'
                          : geoBypassActive
                            ? `QR Unlocked until ${new Date(effectiveGeoBypassUntil).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}`
                            : 'Unlock QR (2h GPS Bypass)'}
                      </button>
                    )}

                    {!isPlanLocked &&
                      cafe?.enablePool !== false &&
                      isPool &&
                      canControlPool &&
                      onStartPool &&
                      !activePoolLog && (
                        <button
                          type="button"
                          onClick={() => onStartPool(table)}
                          className="w-full py-1.5 px-2.5 rounded-xl bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 transition flex items-center justify-center gap-1.5"
                        >
                          <Disc className="w-3.5 h-3.5" /> Start Pool Timer
                        </button>
                      )}

                    {isPlanLocked && !table.openSession && (
                      <div className="text-[11px] text-slate-500 text-center py-1">
                        Upgrade plan in Super Admin to unlock this table.
                      </div>
                    )}

                    {table.openSession && (onOpenCloseTable || onPrintBill) && (
                      <div className="flex items-center gap-1.5">
                        {onPrintBill && (
                          <button
                            type="button"
                            onClick={() => onPrintBill(table.openSession.id)}
                            className="py-1.5 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition flex items-center justify-center gap-1"
                            title="Print running bill"
                          >
                            <Printer className="w-3.5 h-3.5" /> Bill
                          </button>
                        )}
                        {onOpenCloseTable && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenCloseTable({
                                sessionId: table.openSession.id,
                                tableLabel: `Table ${table.tableCode}`,
                                guestName: table.openSession.primaryCustomer?.name,
                              })
                            }
                            className="flex-1 py-1.5 px-2.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition flex items-center justify-center gap-1.5"
                          >
                            <Receipt className="w-3.5 h-3.5" /> Close Table &amp; Settle
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Active Takeaway Orders Strip */}
      {takeawaySessions.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-brand" />
            Active Takeaway Orders ({takeawaySessions.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {takeawaySessions.map((tw) => (
              <div
                key={tw.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="px-2 py-0.5 rounded bg-brand/15 text-brand font-bold mr-2">
                      {tw.takeawayCode || 'TAKEAWAY'}
                    </span>
                    <span className="font-semibold">{tw.primaryCustomer?.name}</span>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {tw.primaryCustomer?.phone} · ₹{Number(tw.runningTotal ?? tw.runningFoodTotal ?? 0).toFixed(0)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onPrintBill && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onPrintBill(tw.id)}
                        title="Print takeaway bill"
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </Button>
                    )}
                    {tw.orders?.[0] && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onOpenEditOrder(tw.orders[0], tw.takeawayCode || 'Takeaway')}
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </Button>
                    )}
                    {onOpenCloseTable && (
                      <Button
                        size="sm"
                        onClick={() =>
                          onOpenCloseTable({
                            sessionId: tw.id,
                            tableLabel: tw.takeawayCode || 'Takeaway',
                            guestName: tw.primaryCustomer?.name,
                          })
                        }
                      >
                        <Receipt className="w-3.5 h-3.5" /> Settle
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  {(tw.orders || []).flatMap((ord) =>
                    (ord.items || [])
                      .filter((i) => i.kdsStatus !== 'CANCELLED')
                      .map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-[11px] rounded bg-slate-50 dark:bg-slate-800/60 px-2 py-1"
                        >
                          <span className="truncate">
                            {item.quantity}x {item.menuItem?.name || 'Item'}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {renderItemStatusPill(ord.status, item.kdsStatus)}
                            {ord.status === 'ACCEPTED' &&
                              item.kdsStatus === 'READY' &&
                              onMarkServed && (
                                <button
                                  type="button"
                                  disabled={servingItemId === item.id}
                                  onClick={() => onMarkServed(item.id)}
                                  className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-700"
                                >
                                  <Check className="w-2.5 h-2.5" /> Serve
                                </button>
                              )}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
