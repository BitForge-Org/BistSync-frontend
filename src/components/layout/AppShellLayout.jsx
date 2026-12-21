import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  Menu,
  X,
  LogOut,
  WifiOff,
  LayoutGrid,
  ClipboardList,
  ChefHat,
  Sliders,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import SafeImage from '../ui/SafeImage';
import Badge from '../ui/Badge';
import AttendanceClockPill from '../attendance/AttendanceClockPill';

const WORKSPACE_LINKS = [
  {
    to: '/super-admin',
    label: 'Super Admin',
    icon: ShieldCheck,
    roles: ['SUPER_ADMIN'],
  },
  {
    to: '/admin',
    label: 'Owner Admin',
    icon: Sliders,
    roles: ['OWNER', 'SUPER_ADMIN'],
  },
  {
    to: '/manager',
    label: 'Manager Floor',
    icon: LayoutGrid,
    roles: ['MANAGER', 'OWNER', 'SUPER_ADMIN'],
  },
  {
    to: '/waiter',
    label: 'Waiter Station',
    icon: ClipboardList,
    roles: ['WAITER', 'MANAGER', 'OWNER', 'SUPER_ADMIN'],
  },
  {
    to: '/kitchen',
    label: 'Kitchen KDS',
    icon: ChefHat,
    roles: ['KITCHEN', 'MANAGER', 'OWNER', 'SUPER_ADMIN'],
  },
];

export default function AppShellLayout({
  title,
  subtitle,
  cafeOverride = null,
  subNavItems = [], // [{ id, label, icon: Icon, badge }]
  activeSubNav,
  onSelectSubNav,
  headerActions = null,
  maxWidthClass = 'max-w-[1600px]',
  children,
}) {
  const { user, cafe: authCafe, logout } = useAuth();
  const { reconnecting } = useSocket();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const cafe = cafeOverride || authCafe;
  const allowedWorkspaces = WORKSPACE_LINKS.filter((item) =>
    item.roles.includes(user?.role)
  );

  let subscriptionBanner = null;
  if (cafe?.planExpiresAt && user?.role !== 'SUPER_ADMIN') {
    const expiryMs = new Date(cafe.planExpiresAt).getTime();
    const daysLeft = Math.ceil((expiryMs - Date.now()) / 86400000);
    if (daysLeft <= 7) {
      const graceDaysLeft = Math.max(0, Math.ceil((expiryMs + 3 * 86400000 - Date.now()) / 86400000));
      subscriptionBanner =
        daysLeft > 0
          ? {
              tone: 'warning',
              text: `Subscription (${cafe.planName || 'PRO'}) expires in ${daysLeft} day(s). Please contact platform support to renew.`,
            }
          : {
              tone: 'danger',
              text:
                graceDaysLeft > 0
                  ? `Subscription expired! ${graceDaysLeft} day(s) of grace left before operations pause.`
                  : 'Subscription grace window ended — renew your plan immediately.',
            };
    }
  }

  const cafeDisplayName =
    cafe?.name || (user?.role === 'SUPER_ADMIN' ? 'Platform Control' : 'Cafe POS');

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Top Cafe Identity Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0">
            <SafeImage
              src={cafe?.logoUrl}
              alt={cafeDisplayName}
              variant="cafe"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
              {cafeDisplayName}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Badge tone="neutral">{user?.role}</Badge>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Section Navigation for Current Workspace */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {subNavItems.length > 0 && (
          <div className="space-y-1">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Current View
            </p>
            {subNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSubNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectSubNav?.(item.id);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition ${
                    isActive
                      ? 'bg-brand text-white shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {Icon && <Icon className="w-4 h-4 shrink-0" />}
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Role-Filtered Workspace Switcher */}
        {allowedWorkspaces.length > 1 && (
          <div className="space-y-1">
            <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Workspaces
            </p>
            {allowedWorkspaces.map((ws) => {
              const Icon = ws.icon;
              const isCurrent = location.pathname.startsWith(ws.to);
              return (
                <NavLink
                  key={ws.to}
                  to={ws.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition ${
                    isCurrent
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{ws.label}</span>
                </NavLink>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Staff Profile & Logout */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="px-2.5 py-1">
          <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
            {user?.name}
          </div>
          <div className="text-[11px] text-slate-400">{user?.phone}</div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-full z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {reconnecting && (
          <div className="bg-amber-600 text-white px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Reconnecting to live cafe server...</span>
          </div>
        )}

        {cafe?.isTrial && (
          <div className="bg-teal-600 text-white px-4 py-1.5 text-xs font-semibold flex flex-wrap items-center justify-center gap-2">
            <span>
              Trial Account —{' '}
              {cafe.trialEndsAt && new Date(cafe.trialEndsAt) > new Date()
                ? `${Math.max(1, Math.ceil((new Date(cafe.trialEndsAt) - new Date()) / 86400000))} days left`
                : 'Trial Expired'}
            </span>
            <a
              href="https://wa.me/919421041540?text=Hi%20TabCore%2C%20I%20would%20like%20to%20upgrade%20my%20trial%20account"
              target="_blank"
              rel="noreferrer"
              className="underline font-bold hover:text-teal-100"
            >
              Contact on WhatsApp (+91 94210 41540)
            </a>
          </div>
        )}

        {subscriptionBanner && (
          <div
            className={`px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 ${
              subscriptionBanner.tone === 'danger'
                ? 'bg-red-600 text-white'
                : 'bg-amber-500 text-slate-950'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{subscriptionBanner.text}</span>
          </div>
        )}

        <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-extrabold leading-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <AttendanceClockPill />
              {headerActions}
            </div>
          </div>
        </header>

        <main className={`flex-1 p-4 sm:p-6 ${maxWidthClass} w-full mx-auto`}>{children}</main>
      </div>
    </div>
  );
}
