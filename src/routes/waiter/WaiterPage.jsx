import { useCallback, useEffect, useState } from 'react';
import { ordersApi } from '../../api/orders.api';
import { poolApi } from '../../api/pool.api';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { useSoundAlert } from '../../hooks/useSoundAlert';
import WaiterLayout from './WaiterLayout';
import PendingOrderCard from './components/PendingOrderCard';
import ReadyToServeList from './components/ReadyToServeList';
import FloorTableGrid from './components/FloorTableGrid';
import PinCancelModal from './components/PinCancelModal';
import RejectOrderModal from './components/RejectOrderModal';
import MergeSplitTableModal from '../manager/components/MergeSplitTableModal';
import TransferTableModal from '../manager/components/TransferTableModal';
import CloseTableModal from '../manager/components/CloseTableModal';
import TableOrderDrawer from '../manager/components/TableOrderDrawer';
import TakeawayOrderDrawer from '../manager/components/TakeawayOrderDrawer';
import EditOrderDrawer from '../manager/components/EditOrderDrawer';
import WalletApprovalPanel from '../manager/components/WalletApprovalPanel';
import ManagerTopBarQuickView from '../manager/components/ManagerTopBarQuickView';
import BillReceiptPrintModal from '../../components/print/BillReceiptPrintModal';

export default function WaiterPage() {
  const { cafe } = useAuth();
  const { socket, reconnectCount } = useSocket();
  const { isUnlocked, unlockAudio, playChime } = useSoundAlert();

  const [activeTab, setActiveTab] = useState('pending');
  const [dashboard, setDashboard] = useState({
    pendingOrders: [],
    readyToServeItems: [],
    floorTables: [],
    takeawaySessions: [],
    menu: [],
  });
  const [pendingTopups, setPendingTopups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyOrderId, setBusyOrderId] = useState('');
  const [servingItemId, setServingItemId] = useState('');
  const [mergeSplitState, setMergeSplitState] = useState({ mode: null, table: null });
  const [transferTarget, setTransferTarget] = useState(null);
  const [closeTarget, setCloseTarget] = useState(null);
  const [orderTableTarget, setOrderTableTarget] = useState(null);
  const [takeawayOpen, setTakeawayOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [printTarget, setPrintTarget] = useState(null);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [data, topupsData] = await Promise.all([
        ordersApi.getWaiterDashboard(),
        cafe?.enableWallet !== false ? poolApi.getPendingTopups().catch(() => []) : Promise.resolve([]),
      ]);
      setDashboard({
        pendingOrders: data.pendingOrders || [],
        readyToServeItems: data.readyToServeItems || [],
        floorTables: data.floorTables || [],
        takeawaySessions: data.takeawaySessions || [],
        menu: data.menu || [],
      });
      setPendingTopups(topupsData || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load waiter queue');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [cafe?.enableWallet]);

  useEffect(() => {
    loadDashboard();
    const timer = setInterval(() => loadDashboard({ silent: true }), 10000);
    return () => clearInterval(timer);
  }, [loadDashboard]);

  useEffect(() => {
    if (reconnectCount > 0) loadDashboard({ silent: true });
  }, [reconnectCount, loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleNewOrder = () => {
      playChime('order');
      loadDashboard({ silent: true });
    };

    const handleDirectServeReady = () => {
      playChime('ready');
      loadDashboard({ silent: true });
    };

    const handleKdsItemUpdated = (item) => {
      if (item?.kdsStatus === 'READY') {
        playChime('ready');
      }
      loadDashboard({ silent: true });
    };

    const handleRefreshOnly = () => {
      loadDashboard({ silent: true });
    };

    socket.on('order_created', handleNewOrder);
    socket.on('direct_serve_ready', handleDirectServeReady);
    socket.on('kds_item_updated', handleKdsItemUpdated);
    socket.on('order_updated', handleRefreshOnly);
    socket.on('order_cancelled', handleRefreshOnly);
    socket.on('floor_updated', handleRefreshOnly);
    socket.on('menu_updated', handleRefreshOnly);
    socket.on('wallet_topup_requested', handleNewOrder);
    socket.on('wallet_updated', handleRefreshOnly);

    return () => {
      socket.off('order_created', handleNewOrder);
      socket.off('direct_serve_ready', handleDirectServeReady);
      socket.off('kds_item_updated', handleKdsItemUpdated);
      socket.off('order_updated', handleRefreshOnly);
      socket.off('order_cancelled', handleRefreshOnly);
      socket.off('floor_updated', handleRefreshOnly);
      socket.off('menu_updated', handleRefreshOnly);
      socket.off('wallet_topup_requested', handleNewOrder);
      socket.off('wallet_updated', handleRefreshOnly);
    };
  }, [socket, loadDashboard, playChime]);

  const handleAcceptOrder = async (order) => {
    setError('');
    setBusyOrderId(order.id);
    try {
      await ordersApi.acceptOrder(order.id);
      await loadDashboard({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to accept order');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleRejectOrder = (order) => {
    setRejectTarget(order);
  };

  const confirmRejectOrder = async (order, reason) => {
    setError('');
    setBusyOrderId(order.id);
    try {
      await ordersApi.rejectOrder(order.id, reason || 'Rejected by waiter');
      await loadDashboard({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject order');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleMarkServed = async (itemId) => {
    setError('');
    setServingItemId(itemId);
    try {
      await ordersApi.markItemServed(itemId);
      await loadDashboard({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to mark item served');
    } finally {
      setServingItemId('');
    }
  };

  const handleConfirmPinCancel = async ({ pin, cancelReason }) => {
    if (!cancelTarget) return;
    if (cancelTarget.type === 'order') {
      await ordersApi.cancelOrderWithPin(cancelTarget.id, { pin, cancelReason });
    } else {
      await ordersApi.cancelItemWithPin(cancelTarget.id, { pin, cancelReason });
    }
    await loadDashboard({ silent: true });
  };

  const handleConfirmMerge = async (payload) => {
    await ordersApi.mergeTables(payload);
    await loadDashboard({ silent: true });
  };

  const handleConfirmSplit = async (payload) => {
    await ordersApi.splitTable(payload);
    await loadDashboard({ silent: true });
  };

  const handleConfirmTransfer = async (payload) => {
    await ordersApi.transferTable(payload);
    await loadDashboard({ silent: true });
  };

  const handlePlaceTableOrder = async (payload) => {
    await ordersApi.placeDirectTableOrder(payload);
    await loadDashboard({ silent: true });
  };

  const handleCreateTakeaway = async (payload) => {
    await ordersApi.createTakeawayOrder(payload);
    await loadDashboard({ silent: true });
  };

  const handleEditOrder = async (orderId, payload) => {
    await ordersApi.editOrderItems(orderId, payload);
    await loadDashboard({ silent: true });
  };

  const handleApproveTopup = async (txId) => {
    setError('');
    try {
      await poolApi.approveTopup(txId);
      await loadDashboard({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve wallet top-up');
    }
  };

  const handleJumpToTable = (table) => {
    setActiveTab('tables');
    setTimeout(() => {
      document
        .getElementById(`floor-table-${table.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  return (
    <WaiterLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      counts={{
        pending: dashboard.pendingOrders.length,
        ready: dashboard.readyToServeItems.length,
        tables: dashboard.floorTables.length,
        wallet: pendingTopups.length,
      }}
      headerActions={
        <ManagerTopBarQuickView
          floorTables={dashboard.floorTables}
          pendingOrders={dashboard.pendingOrders}
          pendingTopups={pendingTopups}
          canControlPool={false}
          onMarkItemServed={handleMarkServed}
          onAcceptOrder={handleAcceptOrder}
          onApproveTopup={handleApproveTopup}
          onOpenCloseTable={(target) => setCloseTarget(target)}
          onOpenPrintBill={(sessionId) => setPrintTarget({ sessionId, autoTriggerPrint: false })}
          onSelectTable={handleJumpToTable}
        />
      }
      isSoundUnlocked={isUnlocked}
      onUnlockSound={unlockAudio}
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading floor queue...</div>
      ) : (
        <div className="space-y-4">
          {/* Quick Order-Line Status Strip */}
          {(() => {
            const inKitchenItems = dashboard.floorTables
              .filter((t) => !t.mergedIntoTableId && t.openSession)
              .flatMap((t) =>
                (t.openSession.orders || [])
                  .filter((o) => o.status === 'ACCEPTED')
                  .flatMap((o) =>
                    (o.items || [])
                      .filter((it) => ['QUEUED', 'PREPARING'].includes(it.kdsStatus))
                      .map((it) => ({ ...it, table: t }))
                  )
              );

            const pills = [
              { id: 'pending', label: 'Pending Approval', count: dashboard.pendingOrders.length, tone: 'coral' },
              { id: 'kitchen', label: 'In Kitchen', count: inKitchenItems.length, tone: 'indigo' },
              { id: 'ready', label: 'Ready to Serve', count: dashboard.readyToServeItems.length, tone: 'teal' },
              { id: 'tables', label: 'All Tables', count: dashboard.floorTables.length, tone: 'neutral' },
            ];

            return (
              <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 shadow-sm">
                {pills.map((p) => {
                  const active = activeTab === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setActiveTab(p.id)}
                      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                          : 'bg-[#F4F6F9] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
                      }`}
                    >
                      <span>{p.label}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] leading-none ${
                          active
                            ? 'bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {p.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {activeTab === 'kitchen' && (() => {
            const inKitchenItems = dashboard.floorTables
              .filter((t) => !t.mergedIntoTableId && t.openSession)
              .flatMap((t) =>
                (t.openSession.orders || [])
                  .filter((o) => o.status === 'ACCEPTED')
                  .flatMap((o) =>
                    (o.items || [])
                      .filter((it) => ['QUEUED', 'PREPARING'].includes(it.kdsStatus))
                      .map((it) => ({ ...it, table: t }))
                  )
              );
            return inKitchenItems.length === 0 ? (
              <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-xs text-slate-500">
                No dishes currently cooking in the kitchen.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {inKitchenItems.map((it) => (
                  <div
                    key={it.id}
                    className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 flex items-center justify-between gap-3 shadow-sm"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold">
                          {it.table.tableCode}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            it.kdsStatus === 'PREPARING'
                              ? 'bg-orange-50 text-orange-700 ring-1 ring-orange-200'
                              : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                          }`}
                        >
                          {it.kdsStatus}
                        </span>
                      </div>
                      <div className="text-sm font-bold truncate">
                        {it.quantity}x {it.menuItem?.name}
                        {it.menuVariant?.name ? ` (${it.menuVariant.name})` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOrderTableTarget(it.table)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                    >
                      + Add Items
                    </button>
                  </div>
                ))}
              </div>
            );
          })()}

          {activeTab === 'pending' && (
            <div className="space-y-3">
              {dashboard.pendingOrders.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-xs text-slate-500">
                  No pending QR orders waiting for approval.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {dashboard.pendingOrders.map((order) => (
                    <PendingOrderCard
                      key={order.id}
                      order={order}
                      busyId={busyOrderId}
                      onAccept={handleAcceptOrder}
                      onReject={handleRejectOrder}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'ready' && (
            <ReadyToServeList
              items={dashboard.readyToServeItems}
              servingId={servingItemId}
              onMarkServed={handleMarkServed}
              onRequestCancelItem={(item) =>
                setCancelTarget({
                  type: 'item',
                  id: item.id,
                  label: `${item.quantity}x ${item.menuItem?.name || 'Item'}`,
                })
              }
            />
          )}

          {activeTab === 'tables' && (
            <FloorTableGrid
              tables={dashboard.floorTables}
              takeawaySessions={dashboard.takeawaySessions}
              servingItemId={servingItemId}
              onMarkServed={handleMarkServed}
              onOpenMerge={(table) => setMergeSplitState({ mode: 'merge', table })}
              onOpenSplit={(table) => setMergeSplitState({ mode: 'split', table })}
              onOpenTransfer={(table) => setTransferTarget(table)}
              onOpenAddOrder={(table) => setOrderTableTarget(table)}
              onOpenEditOrder={(order, tableLabel) => setEditTarget({ order, tableLabel })}
              onOpenCloseTable={(target) => setCloseTarget(target)}
              onRequestCancelOrder={(ord) =>
                setCancelTarget({
                  type: 'order',
                  id: ord.id,
                  label: `Order #${ord.id.slice(0, 6)}`,
                })
              }
              onOpenTakeaway={() => setTakeawayOpen(true)}
              onPrintBill={(sessionId) => setPrintTarget({ sessionId, autoTriggerPrint: false })}
            />
          )}

          {activeTab === 'wallet' && (
            <WalletApprovalPanel
              pendingTopups={pendingTopups}
              onRefresh={() => loadDashboard({ silent: true })}
            />
          )}
        </div>
      )}

      <MergeSplitTableModal
        mode={mergeSplitState.mode}
        initialPrimaryTable={mergeSplitState.table}
        tables={dashboard.floorTables}
        onClose={() => setMergeSplitState({ mode: null, table: null })}
        onConfirmMerge={handleConfirmMerge}
        onConfirmSplit={handleConfirmSplit}
      />

      <TransferTableModal
        open={Boolean(transferTarget)}
        initialFromTable={transferTarget}
        tables={dashboard.floorTables}
        onClose={() => setTransferTarget(null)}
        onConfirmTransfer={handleConfirmTransfer}
      />

      <CloseTableModal
        target={closeTarget}
        onClose={() => setCloseTarget(null)}
        onSuccess={() => loadDashboard({ silent: true })}
        onPrintBill={(sessionId, opts) =>
          setPrintTarget({ sessionId, autoTriggerPrint: Boolean(opts?.autoTriggerPrint) })
        }
      />

      <TableOrderDrawer
        table={orderTableTarget}
        tables={dashboard.floorTables}
        menu={dashboard.menu}
        onSwitchTable={(t) => setOrderTableTarget(t)}
        onPrintBill={(sessionId) => setPrintTarget({ sessionId, autoTriggerPrint: false })}
        onClose={() => setOrderTableTarget(null)}
        onSubmit={handlePlaceTableOrder}
      />

      <TakeawayOrderDrawer
        open={takeawayOpen}
        menu={dashboard.menu}
        onClose={() => setTakeawayOpen(false)}
        onSubmit={handleCreateTakeaway}
      />

      <EditOrderDrawer
        target={editTarget}
        menu={dashboard.menu}
        onClose={() => setEditTarget(null)}
        onSave={handleEditOrder}
      />

      <PinCancelModal
        target={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmPinCancel}
      />

      <RejectOrderModal
        order={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onConfirm={confirmRejectOrder}
      />

      <BillReceiptPrintModal
        sessionId={printTarget?.sessionId}
        autoTriggerPrint={Boolean(printTarget?.autoTriggerPrint)}
        onClose={() => setPrintTarget(null)}
      />
    </WaiterLayout>
  );
}
