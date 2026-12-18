import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../../api/admin.api';
import { inventoryApi } from '../../api/inventory.api';
import { shiftsApi } from '../../api/shifts.api';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useSocket } from '../../contexts/SocketContext';
import AdminLayout from './AdminLayout';
import MenuManager from './components/MenuManager';
import AddonLibraryManager from './components/AddonLibraryManager';
import InventoryManager from './components/InventoryManager';
import ZoneManager from './components/ZoneManager';
import TableQrManager from './components/TableQrManager';
import StaffManager from './components/StaffManager';
import StaffActivityCard from '../manager/components/StaffActivityCard';
import WalletDashboardView from '../manager/components/WalletDashboardView';
import CashShiftPanel from '../manager/components/CashShiftPanel';
import OperationsDashboard from '../manager/components/OperationsDashboard';
import CafeSettingsForm from './components/CafeSettingsForm';
import AttendancePanel from './components/AttendancePanel';
import ExpensesView from './components/ExpensesView';
import SuppliersView from './components/SuppliersView';
import BillReceiptPrintModal from '../../components/print/BillReceiptPrintModal';

export default function AdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [cafe, setCafe] = useState(null);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [redFlags, setRedFlags] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [addons, setAddons] = useState([]);
  const [addonCategories, setAddonCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [zones, setZones] = useState([]);
  const [tables, setTables] = useState([]);
  const [staff, setStaff] = useState([]);
  const [staffActivity, setStaffActivity] = useState([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [printSessionId, setPrintSessionId] = useState(null);
  const [inventoryTick, setInventoryTick] = useState(0);
  const [shiftsTick, setShiftsTick] = useState(0);
  const [lowStockCount, setLowStockCount] = useState(0);

  const { applyCafeTheme } = useTheme();
  const { socket, joinCafe, reconnectCount } = useSocket();

  const loadAddonsAndMenu = useCallback(async () => {
    const [addonsData, addonCatsData, menuData] = await Promise.all([
      adminApi.getAddons(),
      adminApi.getAddonCategories(),
      adminApi.getMenu(),
    ]);
    setAddons(addonsData);
    setAddonCategories(addonCatsData);
    setMenuItems(menuData);
  }, []);

  const loadZonesAndTables = useCallback(async () => {
    const [zonesData, tablesData] = await Promise.all([
      adminApi.getZones(),
      adminApi.getTables(),
    ]);
    setZones(zonesData);
    setTables(tablesData);
  }, []);

  const loadStaff = useCallback(async () => {
    const staffData = await adminApi.getStaff();
    setStaff(staffData);
  }, []);

  const loadStaffActivity = useCallback(async () => {
    setActivityLoading(true);
    try {
      const data = await adminApi.getStaffActivity();
      setStaffActivity(data || []);
    } finally {
      setActivityLoading(false);
    }
  }, []);

  const loadDashboardStats = useCallback(async () => {
    setDashboardLoading(true);
    try {
      const [data, flags] = await Promise.all([
        adminApi.getDashboard(),
        shiftsApi.getOwnerRedFlags().catch(() => null),
      ]);
      setDashboardStats(data);
      if (flags) setRedFlags(flags);
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const loadLowStockCount = useCallback(async () => {
    try {
      const inv = await inventoryApi.getInventory();
      setLowStockCount(Number(inv?.summary?.lowStockCount || 0));
    } catch {
      // Non-fatal fallback
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cafeData, addonsData, addonCatsData, menuData, zonesData, tablesData, staffData, statsData, invData, flagsData] =
        await Promise.all([
          adminApi.getCafe(),
          adminApi.getAddons(),
          adminApi.getAddonCategories(),
          adminApi.getMenu(),
          adminApi.getZones(),
          adminApi.getTables(),
          adminApi.getStaff(),
          adminApi.getDashboard().catch(() => null),
          inventoryApi.getInventory().catch(() => null),
          shiftsApi.getOwnerRedFlags().catch(() => null),
        ]);
      setCafe(cafeData);
      applyCafeTheme(cafeData);
      joinCafe({ cafeId: cafeData.id });
      setAddons(addonsData);
      setAddonCategories(addonCatsData);
      setMenuItems(menuData);
      setZones(zonesData);
      setTables(tablesData);
      setStaff(staffData);
      if (statsData) setDashboardStats(statsData);
      if (invData?.summary) setLowStockCount(Number(invData.summary.lowStockCount || 0));
      if (flagsData) setRedFlags(flagsData);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load Owner Admin console');
    } finally {
      setLoading(false);
    }
  }, [applyCafeTheme, joinCafe]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadDashboardStats();
    } else if (activeTab === 'activity') {
      loadStaffActivity();
    }
  }, [activeTab, loadDashboardStats, loadStaffActivity]);

  useEffect(() => {
    if (reconnectCount > 0) loadAll();
  }, [reconnectCount, loadAll]);

  useEffect(() => {
    if (!socket) return undefined;
    const handleInventoryOrMenuChange = () => {
      setInventoryTick((n) => n + 1);
      loadAddonsAndMenu().catch(() => {});
      loadLowStockCount();
    };
    const handleShiftClosed = () => {
      setShiftsTick((n) => n + 1);
      shiftsApi.getOwnerRedFlags().then((f) => f && setRedFlags(f)).catch(() => {});
    };
    socket.on('low_stock_alert', handleInventoryOrMenuChange);
    socket.on('inventory_updated', handleInventoryOrMenuChange);
    socket.on('menu_updated', handleInventoryOrMenuChange);
    socket.on('shift_closed', handleShiftClosed);
    return () => {
      socket.off('low_stock_alert', handleInventoryOrMenuChange);
      socket.off('inventory_updated', handleInventoryOrMenuChange);
      socket.off('menu_updated', handleInventoryOrMenuChange);
      socket.off('shift_closed', handleShiftClosed);
    };
  }, [socket, loadAddonsAndMenu, loadLowStockCount]);

  return (
    <AdminLayout
      cafe={cafe}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      lowStockCount={lowStockCount}
    >
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading cafe dashboard...</div>
      ) : (
        <>
          {activeTab === 'dashboard' && (
            <OperationsDashboard
              stats={dashboardStats}
              redFlags={redFlags}
              loading={dashboardLoading}
              onRefresh={loadDashboardStats}
              onPrintBill={(sessionId) => setPrintSessionId(sessionId)}
            />
          )}
          {activeTab === 'menu' && (
            <MenuManager menuItems={menuItems} addons={addons} onReload={loadAddonsAndMenu} />
          )}
          {activeTab === 'addons' && (
            <AddonLibraryManager
              addons={addons}
              addonCategories={addonCategories}
              onReload={loadAddonsAndMenu}
            />
          )}
          {activeTab === 'inventory' && (
            <InventoryManager reloadSignal={inventoryTick} onChanged={loadLowStockCount} />
          )}
          {activeTab === 'zones' && (
            <ZoneManager zones={zones} onReload={loadZonesAndTables} />
          )}
          {activeTab === 'tables' && (
            <TableQrManager tables={tables} zones={zones} onReload={loadZonesAndTables} />
          )}
          {activeTab === 'staff' && (
            <StaffManager staff={staff} userRole={user?.role} onReload={loadStaff} />
          )}
          {activeTab === 'wallets' && <WalletDashboardView />}
          {activeTab === 'shifts' && <CashShiftPanel reloadSignal={shiftsTick} />}
          {activeTab === 'activity' && (
            <StaffActivityCard
              activity={staffActivity}
              loading={activityLoading}
              onRefresh={loadStaffActivity}
            />
          )}
          {activeTab === 'attendance' && <AttendancePanel />}
          {activeTab === 'expenses' && <ExpensesView />}
          {activeTab === 'suppliers' && <SuppliersView />}
          {activeTab === 'settings' && (
            <CafeSettingsForm cafe={cafe} onCafeUpdated={setCafe} />
          )}
        </>
      )}
      <BillReceiptPrintModal
        sessionId={printSessionId}
        onClose={() => setPrintSessionId(null)}
      />
    </AdminLayout>
  );
}
