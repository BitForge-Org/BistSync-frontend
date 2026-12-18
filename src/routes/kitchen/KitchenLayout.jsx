import { Volume2, VolumeX, RefreshCw } from 'lucide-react';
import AppShellLayout from '../../components/layout/AppShellLayout';
import SoundUnlockBanner from '../../components/ui/SoundUnlockBanner';
import Button from '../../components/ui/Button';

export default function KitchenLayout({
  kdsMode,
  totalActive,
  isSoundUnlocked,
  onUnlockSound,
  onRefresh,
  children,
}) {
  const headerActions = (
    <>
      <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold">
        {kdsMode}
      </span>
      <button
        type="button"
        onClick={onUnlockSound}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border ${
          isSoundUnlocked
            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'border-amber-500/40 bg-amber-500/10 text-amber-600'
        }`}
      >
        {isSoundUnlocked ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        {isSoundUnlocked ? 'Chime On' : 'Enable Chime'}
      </button>
      <Button variant="ghost" size="sm" onClick={onRefresh} title="Refresh tickets">
        <RefreshCw className="w-4 h-4" />
      </Button>
    </>
  );

  return (
    <AppShellLayout
      title="Kitchen Display System"
      subtitle={`Active Tickets: ${totalActive} · Mode: ${kdsMode}`}
      headerActions={headerActions}
    >
      <div className="space-y-4">
        <SoundUnlockBanner isUnlocked={isSoundUnlocked} onUnlock={onUnlockSound} />
        {children}
      </div>
    </AppShellLayout>
  );
}
