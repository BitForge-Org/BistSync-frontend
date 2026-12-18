import { BellRing, CheckCircle2, LayoutGrid, Wallet } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import AppShellLayout from '../../components/layout/AppShellLayout';
import SoundUnlockBanner from '../../components/ui/SoundUnlockBanner';

export default function WaiterLayout({
  activeTab,
  onTabChange,
  counts = { pending: 0, ready: 0, tables: 0, wallet: 0 },
  headerActions = null,
  isSoundUnlocked,
  onUnlockSound,
  children,
}) {
  const { cafe } = useAuth();
  const subNavItems = [
    { id: 'pending', label: 'New Orders', icon: BellRing, badge: counts.pending },
    { id: 'ready', label: 'Ready to Serve', icon: CheckCircle2, badge: counts.ready },
    { id: 'tables', label: 'Floor Tables', icon: LayoutGrid, badge: counts.tables },
    ...(cafe?.enableWallet !== false
      ? [{ id: 'wallet', label: 'Pool Wallets', icon: Wallet, badge: counts.wallet }]
      : []),
  ];

  return (
    <AppShellLayout
      title="Waiter Floor Station"
      subtitle="Approve QR Orders, Serve Ready Items & Edit Table Orders"
      subNavItems={subNavItems}
      activeSubNav={activeTab}
      onSelectSubNav={onTabChange}
      headerActions={headerActions}
    >
      <div className="space-y-4">
        <SoundUnlockBanner isUnlocked={isSoundUnlocked} onUnlock={onUnlockSound} />
        {children}
      </div>
    </AppShellLayout>
  );
}
