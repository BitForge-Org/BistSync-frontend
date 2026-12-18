import {
  AlertTriangle,
  Banknote,
  BarChart3,
  UtensilsCrossed,
  Sparkles,
  Package,
  QrCode,
  MapPin,
  Users,
  Award,
  Wallet,
  Settings,
  Clock,
  Receipt,
  Truck,
} from 'lucide-react';
import AppShellLayout from '../../components/layout/AppShellLayout';

export default function AdminLayout({
  cafe,
  activeTab,
  onTabChange,
  lowStockCount = 0,
  children,
}) {
  const subNav = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'menu', label: 'Menu & Variants', icon: UtensilsCrossed },
    { id: 'addons', label: 'Shared Add-ons', icon: Sparkles },
    ...(cafe?.enableInventory !== false
      ? [{ id: 'inventory', label: 'Inventory & Stock', icon: Package, badge: lowStockCount }]
      : []),
    { id: 'zones', label: 'Floor Zones', icon: MapPin },
    { id: 'tables', label: 'Tables & QR', icon: QrCode },
    { id: 'staff', label: 'Staff Accounts', icon: Users },
    ...(cafe?.enableWallet !== false
      ? [{ id: 'wallets', label: 'Wallets & Ledger', icon: Wallet }]
      : []),
    { id: 'shifts', label: 'Cash & Shifts', icon: Banknote },
    ...(cafe?.enableAttendance !== false
      ? [{ id: 'attendance', label: 'Attendance', icon: Clock }]
      : []),
    ...(cafe?.enableExpenses !== false
      ? [{ id: 'expenses', label: 'Expenses', icon: Receipt }]
      : []),
    ...(cafe?.enableSuppliers !== false
      ? [{ id: 'suppliers', label: 'Suppliers', icon: Truck }]
      : []),
    { id: 'activity', label: 'Staff Activity', icon: Award },
    { id: 'settings', label: 'Cafe & Theme', icon: Settings },
  ];

  const headerActions =
    cafe?.enableInventory !== false && lowStockCount > 0 ? (
      <button
        type="button"
        onClick={() => onTabChange?.('inventory')}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border border-amber-400 bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25 transition"
        title="Jump to Inventory & Stock"
      >
        <AlertTriangle className="w-3.5 h-3.5" />
        <span>Low Stock</span>
        <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[11px] leading-none">
          {lowStockCount}
        </span>
      </button>
    ) : null;

  return (
    <AppShellLayout
      title={cafe?.name ? `${cafe.name} · Admin` : 'Owner Admin Console'}
      subtitle="Menu, Zones, Tables, Staff & Cafe Branding"
      cafeOverride={cafe}
      subNavItems={subNav}
      activeSubNav={activeTab}
      onSelectSubNav={onTabChange}
      headerActions={headerActions}
    >
      {children}
    </AppShellLayout>
  );
}
