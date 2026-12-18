import { Award, Banknote, BarChart3, BellRing, Clock, IndianRupee, LayoutGrid, Package, Receipt, Truck, UtensilsCrossed, Wallet } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import AppShellLayout from '../../components/layout/AppShellLayout';
import SoundUnlockBanner from '../../components/ui/SoundUnlockBanner';

export default function ManagerLayout({
  activeTab,
  onTabChange,
  counts = { floor: 0, orders: 0, wallet: 0, lowStock: 0 },
  headerActions = null,
  isSoundUnlocked,
  onUnlockSound,
  children,
}) {
  const { cafe } = useAuth();
  const subNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'floor', label: 'Floor & Tables', icon: LayoutGrid, badge: counts.floor },
    { id: 'orders', label: 'Incoming & Ready', icon: BellRing, badge: counts.orders },
    { id: 'stock', label: 'Menu Stock', icon: UtensilsCrossed },
    ...(cafe?.enableInventory !== false
      ? [
          {
            id: 'inventory',
            label: 'Inventory & Stock',
            icon: Package,
            badge: counts.lowStock || 0,
          },
        ]
      : []),
    ...(cafe?.enableWallet !== false
      ? [
          { id: 'wallet', label: 'Wallet & Top-Ups', icon: Wallet, badge: counts.wallet },
          { id: 'ledger', label: 'Wallets & Ledger', icon: IndianRupee },
        ]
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
  ];

  return (
    <AppShellLayout
      title="Manager Command Center"
      subtitle="Zoned Floor, Merge/Split, Takeaway & Live Orders"
      subNavItems={subNavItems}
      activeSubNav={activeTab}
      onSelectSubNav={onTabChange}
      headerActions={headerActions}
    >
      <div className="space-y-5">
        <SoundUnlockBanner isUnlocked={isSoundUnlocked} onUnlock={onUnlockSound} />
        {children}
      </div>
    </AppShellLayout>
  );
}
