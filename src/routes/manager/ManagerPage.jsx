import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/admin.api';
import { ordersApi } from '../../api/orders.api';
import { poolApi } from '../../api/pool.api';
import { inventoryApi } from '../../api/inventory.api';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { useSoundAlert } from '../../hooks/useSoundAlert';
import ManagerLayout from './ManagerLayout';
import ManagerLiveStats from './components/ManagerLiveStats';
import ZoneFloorPlan from './components/ZoneFloorPlan';
import MergeSplitTableModal from './components/MergeSplitTableModal';
import TransferTableModal from './components/TransferTableModal';
import StartPoolModal from './components/StartPoolModal';
import CloseTableModal from './components/CloseTableModal';
import TableOrderDrawer from './components/TableOrderDrawer';
import TakeawayOrderDrawer from './components/TakeawayOrderDrawer';
import EditOrderDrawer from './components/EditOrderDrawer';
import OperationsDashboard from './components/OperationsDashboard';
import WalletApprovalPanel from './components/WalletApprovalPanel';
import WalletDashboardView from './components/WalletDashboardView';
import MenuStockManager from './components/MenuStockManager';
import InventoryManager from '../admin/components/InventoryManager';
import CashShiftPanel from './components/CashShiftPanel';
import AttendancePanel from '../admin/components/AttendancePanel';
import ExpensesView from '../admin/components/ExpensesView';
import SuppliersView from '../admin/components/SuppliersView';
import StaffActivityCard from './components/StaffActivityCard';
import PendingOrderCard from '../waiter/components/PendingOrderCard';
import ReadyToServeList from '../waiter/components/ReadyToServeList';
import PinCancelModal from '../waiter/components/PinCancelModal';
import RejectOrderModal from '../waiter/components/RejectOrderModal';
import ManagerTopBarQuickView from './components/ManagerTopBarQuickView';
import BillReceiptPrintModal from '../../components/print/BillReceiptPrintModal';
import NetworkSecurityCard from '../admin/components/NetworkSecurityCard';
import Modal from '../../components/ui/Modal';
import { Wifi } from 'lucide-react';

export default function ManagerPage() {
  const { user, cafe } = useAuth();
  const [networkModalOpen, setNetworkModalOpen] = useState(false);
  const { socket, reconnectCount } = useSocket();
  const { isUnlocked, unlockAudio, playChime } = useSoundAlert();
  const canControlPool = ['MANAGER', 'OWNER', 'SUPER_ADMIN'].includes(user?.role);

  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboard, setDashboard] = useState({
    pendingOrders: [],
    readyToServeItems: [],
    floorTables: [],
    takeawaySessions: [],
    menu: [],
  });
  const [opsStats, setOpsStats] = useState(null);
  const [opsLoading, setOpsLoading] = useState(false);
  const [pendingTopups, setPendingTopups] = useState([]);
  const [zones, setZones] = useState([]);
  const [staffActivity, setStaffActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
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
  const [startPoolTable, setStartPoolTable] = useState(null);
  const [stoppingPoolId, setStoppingPoolId] = useState('');
  const [poolAlerts, setPoolAlerts] = useState([]);
  const [printTarget, setPrintTarget] = useState(null);
  const [menuReloadTick, setMenuReloadTick] = useState(0);
  const [inventoryReloadTick, setInventoryReloadTick] = useState(0);
  const [shiftsReloadTick, setShiftsReloadTick] = useState(0);
  const [lowStockItems, setLowStockItems] = useState([]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    try {
      const data = await adminApi.getStaffActivity();
      setStaffActivity(data || []);
    } catch {
      // Non-fatal fallback
    } finally {
      setActivityLoading(false);
    }
  }, []);

  const loadOpsStats = useCallback(async () => {
    setOpsLoading(true);
    try {
      const data = await adminApi.getDashboard();
      setOpsStats(data);
    } catch {
      // Non-fatal fallback
    } finally {
      setOpsLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [data, zonesData, statsData, topupsData, invData] = await Promise.all([
        ordersApi.getWaiterDashboard(),
        adminApi.getZones().catch(() => []),
        adminApi.getDashboard().catch(() => null),
        cafe?.enableWallet !== false ? poolApi.getPendingTopups().catch(() => []) : Promise.resolve([]),
        cafe?.enableInventory !== false ? inventoryApi.getInventory().catch(() => null) : Promise.resolve(null),
      ]);
      setDashboard({
        pendingOrders: data.pendingOrders || [],
        readyToServeItems: data.readyToServeItems || [],
        floorTables: data.floorTables || [],
        takeawaySessions: data.takeawaySessions || [],
        menu: data.menu || [],
      });
      setZones(zonesData || []);
      setPendingTopups(topupsData || []);
      setLowStockItems(
        (invData?.items || []).filter((item) => item.isLowStock || item.isOutOfStock)
      );
      if (statsData) setOpsStats(statsData);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load manager floor data');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [cafe?.enableInventory, cafe?.enableWallet]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (activeTab === 'activity') {
      loadActivity();
    }
  }, [activeTab, loadActivity]);

  useEffect(() => {
    if (reconnectCount > 0) loadDashboard({ silent: true });
  }, [reconnectCount, loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleNewOrder = () => {
      playChime('order');
      loadDashboard({ silent: true });
    };
    const handleReady = () => {
      playChime('ready');
      loadDashboard({ silent: true });
    };
    const handleKdsUpdate = (item) => {
      if (item?.kdsStatus === 'READY') playChime('ready');
      loadDashboard({ silent: true });
    };
    const handleRefresh = () => loadDashboard({ silent: true });
    const handlePoolWarning = (payload) => {
      playChime('ready');
      setPoolAlerts((prev) => {
        const key = `${payload.poolLogId}-WARN`;
        if (prev.some((a) => a.key === key)) return prev;
        return [
          {
            key,
            poolLogId: payload.poolLogId,
            tableCode: payload.tableCode,
            type: 'warning',
            message: `Table ${payload.tableCode} (${payload.customerName || 'Player'}): ${payload.remainingMins} min(s) left on prepaid pool timer.`,
          },
          ...prev,
        ];
      });
      loadDashboard({ silent: true });
    };
    const handlePoolExpired = (payload) => {
      playChime('order');
      setPoolAlerts((prev) => {
        const filtered = prev.filter((a) => a.poolLogId !== payload.poolLogId);
        return [
          {
            key: `${payload.poolLogId}-EXPIRED`,
            poolLogId: payload.poolLogId,
            tableCode: payload.tableCode,
            type: 'expired',
            message: `Table ${payload.tableCode} (${payload.customerName || 'Player'}) prepaid time expired — overtime billing active!`,
          },
          ...filtered,
        ];
      });
      loadDashboard({ silent: true });
    };

    const handleMenuUpdated = () => {
      setMenuReloadTick((n) => n + 1);
      setInventoryReloadTick((n) => n + 1);
      loadDashboard({ silent: true });
    };

    const handleLowStock = () => {
      playChime('order');
      setInventoryReloadTick((n) => n + 1);
      setMenuReloadTick((n) => n + 1);
      loadDashboard({ silent: true });
    };

    const handleShiftClosed = () => {
      setShiftsReloadTick((n) => n + 1);
      loadDashboard({ silent: true });
    };

    socket.on('order_created', handleNewOrder);
    socket.on('direct_serve_ready', handleReady);
    socket.on('kds_item_updated', handleKdsUpdate);
    socket.on('order_updated', handleRefresh);
    socket.on('order_cancelled', handleRefresh);
    socket.on('floor_updated', handleRefresh);
    socket.on('menu_updated', handleMenuUpdated);
    socket.on('low_stock_alert', handleLowStock);
    socket.on('inventory_updated', handleMenuUpdated);
    socket.on('shift_closed', handleShiftClosed);
    socket.on('wallet_topup_requested', handleNewOrder);
    socket.on('wallet_updated', handleRefresh);
    socket.on('pool_time_warning', handlePoolWarning);
    socket.on('pool_time_expired', handlePoolExpired);

    return () => {
      socket.off('order_created', handleNewOrder);
      socket.off('direct_serve_ready', handleReady);
      socket.off('kds_item_updated', handleKdsUpdate);
      socket.off('order_updated', handleRefresh);
      socket.off('order_cancelled', handleRefresh);
      socket.off('floor_updated', handleRefresh);
      socket.off('menu_updated', handleMenuUpdated);
      socket.off('low_stock_alert', handleLowStock);
      socket.off('inventory_updated', handleMenuUpdated);
      socket.off('shift_closed', handleShiftClosed);
      socket.off('wallet_topup_requested', handleNewOrder);
      socket.off('wallet_updated', handleRefresh);
      socket.off('pool_time_warning', handlePoolWarning);
      socket.off('pool_time_expired', handlePoolExpired);
    };
  }, [socket, loadDashboard, playChime]);

  const handleAcceptOrder = async (order) => {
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
    setBusyOrderId(order.id);
    try {
      await ordersApi.rejectOrder(order.id, reason || 'Rejected by manager');
      await loadDashboard({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject order');
    } finally {
      setBusyOrderId('');
    }
  };

  const handleMarkServed = async (itemId) => {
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

  const handleStopPoolTimer = async (poolLog) => {
    setStoppingPoolId(poolLog.id);
    setError('');
    try {
      await poolApi.stopPoolTimer(poolLog.id);
      setPoolAlerts((prev) => prev.filter((a) => a.poolLogId !== poolLog.id));
      await loadDashboard({ silent: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to stop pool timer');
    } finally {
      setStoppingPoolId('');
    }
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
    setActiveTab('floor');
    setTimeout(() => {
      document
        .getElementById(`floor-table-${table.id}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  return (
    <ManagerLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      counts={{
        floor: dashboard.floorTables.length,
        orders: dashboard.pendingOrders.length + dashboard.readyToServeItems.length,
        wallet: pendingTopups.length,
        lowStock: lowStockItems.length,
      }}
      headerActions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNetworkModalOpen(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              cafe?.requireStaffIpCheck
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
            }`}
            title="Manage Cafe Wi-Fi Public IP Lock"
          >
            <Wifi className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Wi-Fi IP</span>
          </button>
          <ManagerTopBarQuickView
            floorTables={dashboard.floorTables}
            pendingOrders={dashboard.pendingOrders}
            pendingTopups={cafe?.enableWallet !== false ? pendingTopups : []}
            lowStockItems={cafe?.enableInventory !== false ? lowStockItems : []}
            canControlPool={canControlPool}
            onMarkItemServed={handleMarkServed}
            onAcceptOrder={handleAcceptOrder}
            onApproveTopup={handleApproveTopup}
            onStopPool={handleStopPoolTimer}
            onOpenCloseTable={(target) => setCloseTarget(target)}
            onOpenPrintBill={(sessionId) => setPrintTarget({ sessionId, autoTriggerPrint: false })}
            onSelectTable={handleJumpToTable}
            onOpenInventory={() => setActiveTab('inventory')}
          />
        </div>
      }
      isSoundUnlocked={isUnlocked}
      onUnlockSound={unlockAudio}
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {poolAlerts.length > 0 && (
        <div className="space-y-2">
          {poolAlerts.map((alert) => (
            <div
              key={alert.key}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${
                alert.type === 'expired'
                  ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                  : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
              }`}
            >
              <span className="font-medium">{alert.message}</span>
              <button
                type="button"
                onClick={() =>
                  setPoolAlerts((prev) => prev.filter((item) => item.key !== alert.key))
                }
                className="text-xs font-semibold underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          ))}
        </div>
      )}

      <ManagerLiveStats
        floorTables={dashboard.floorTables}
        pendingOrders={dashboard.pendingOrders}
        readyToServeItems={dashboard.readyToServeItems}
        takeawaySessions={dashboard.takeawaySessions}
      />

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading floor command center...</div>
      ) : activeTab === 'dashboard' ? (
        <OperationsDashboard
          stats={opsStats}
          loading={opsLoading}
          onRefresh={loadOpsStats}
          onPrintBill={(sessionId) => setPrintTarget({ sessionId, autoTriggerPrint: false })}
        />
      ) : activeTab === 'floor' ? (
        <ZoneFloorPlan
          tables={dashboard.floorTables}
          zones={zones}
          takeawaySessions={dashboard.takeawaySessions}
          servingItemId={servingItemId}
          canControlPool={canControlPool}
          stoppingPoolId={stoppingPoolId}
          onMarkServed={handleMarkServed}
          onStartPool={(table) => setStartPoolTable(table)}
          onStopPool={handleStopPoolTimer}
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
      ) : activeTab === 'stock' ? (
        <MenuStockManager reloadSignal={menuReloadTick} />
      ) : activeTab === 'inventory' ? (
        <InventoryManager reloadSignal={inventoryReloadTick} />
      ) : activeTab === 'wallet' ? (
        <WalletApprovalPanel
          pendingTopups={pendingTopups}
          onRefresh={() => loadDashboard({ silent: true })}
        />
      ) : activeTab === 'ledger' ? (
        <WalletDashboardView />
      ) : activeTab === 'shifts' ? (
        <CashShiftPanel reloadSignal={shiftsReloadTick} />
      ) : activeTab === 'attendance' ? (
        <AttendancePanel />
      ) : activeTab === 'expenses' ? (
        <ExpensesView />
      ) : activeTab === 'suppliers' ? (
        <SuppliersView />
      ) : activeTab === 'activity' ? (
        <StaffActivityCard
          activity={staffActivity}
          loading={activityLoading}
          onRefresh={loadActivity}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Pending QR Approvals ({dashboard.pendingOrders.length})
            </h2>
            {dashboard.pendingOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
                No pending QR orders waiting for approval.
              </div>
            ) : (
              dashboard.pendingOrders.map((order) => (
                <PendingOrderCard
                  key={order.id}
                  order={order}
                  busyId={busyOrderId}
                  onAccept={handleAcceptOrder}
                  onReject={handleRejectOrder}
                />
              ))
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Ready to Serve ({dashboard.readyToServeItems.length})
            </h2>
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
          </div>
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

      <StartPoolModal
        open={Boolean(startPoolTable)}
        table={startPoolTable}
        onClose={() => setStartPoolTable(null)}
        onStarted={() => loadDashboard({ silent: true })}
      />

      <BillReceiptPrintModal
        sessionId={printTarget?.sessionId}
        autoTriggerPrint={Boolean(printTarget?.autoTriggerPrint)}
        onClose={() => setPrintTarget(null)}
      />

      <Modal
        open={networkModalOpen}
        onClose={() => setNetworkModalOpen(false)}
        title="Cafe Wi-Fi & Network IP Settings"
        maxWidth="max-w-xl"
      >
        <NetworkSecurityCard onUpdated={() => loadDashboard({ silent: true })} />
      </Modal>
    </ManagerLayout>
  );
}
