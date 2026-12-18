import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { publicQrApi } from '../../../api/publicQr.api';
import { poolApi } from '../../../api/pool.api';
import { useTheme } from '../../../contexts/ThemeContext';
import { useSocket } from '../../../contexts/SocketContext';
import PageLoader from '../../../components/ui/PageLoader';
import CustomerQrLayout from './CustomerQrLayout';
import EntryGateModal from './components/EntryGateModal';
import MenuCategoryTabs from './components/MenuCategoryTabs';
import MenuItemCard from './components/MenuItemCard';
import ItemCustomizeSheet from './components/ItemCustomizeSheet';
import CartDrawer from './components/CartDrawer';
import LiveOrderTracker from './components/LiveOrderTracker';
import CustomerBillView from './components/CustomerBillView';
import QrWalletCard from './components/QrWalletCard';
import PoolTimerBanner from '../../manager/components/PoolTimerBanner';
import {
  clearGuestSession,
  getSavedGuestSession,
  saveGuestSession,
} from './customerStorage';

export default function CustomerQrPage() {
  const { qrToken } = useParams();
  const { applyCafeTheme } = useTheme();
  const { socket, connected, reconnectCount, joinCafe, joinSession } = useSocket();

  const [context, setContext] = useState(null);
  const [guestSession, setGuestSession] = useState(null);
  const [sessionData, setSessionData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('menu');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [quickServeOnly, setQuickServeOnly] = useState(false);
  const [customizingItem, setCustomizingItem] = useState(null);
  const [cart, setCart] = useState([]);
  const [closedReceipt, setClosedReceipt] = useState(null);
  const [walletData, setWalletData] = useState(null);
  const [poolAlert, setPoolAlert] = useState(null);
  const [geoCoords, setGeoCoords] = useState(null);
  const [geoState, setGeoState] = useState(null);
  const [retryingGeo, setRetryingGeo] = useState(false);

  const loadWallet = useCallback(
    async (customerId, sessionIdOverride) => {
      if (!customerId) {
        setWalletData(null);
        return null;
      }
      try {
        const data = await poolApi.getCustomerWalletPublic(customerId, {
          sessionId: sessionIdOverride ?? guestSession?.sessionId,
          qrToken,
        });
        setWalletData(data);
        return data;
      } catch {
        return null;
      }
    },
    [guestSession?.sessionId, qrToken]
  );

  const refreshSession = useCallback(
    async (sessionId) => {
      if (!sessionId) return null;
      try {
        const data = await publicQrApi.getSession(sessionId);
        if (data.status === 'CLOSED') {
          clearGuestSession(qrToken);
          setGuestSession(null);
          setSessionData(null);
          return null;
        }
        setSessionData(data);
        return data;
      } catch {
        clearGuestSession(qrToken);
        setGuestSession(null);
        setSessionData(null);
        return null;
      }
    },
    [qrToken]
  );

  const getBrowserCoords = useCallback(
    () =>
      new Promise((resolve) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
          resolve(null);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 8000 }
        );
      }),
    []
  );

  const loadTable = useCallback(
    async (explicitCoords = null, allowAutoGeoPrompt = true) => {
      setError('');
      const coordsToUse = explicitCoords || geoCoords;
      try {
        const data = await publicQrApi.getTableContext(qrToken, coordsToUse);
        setGeoState(null);
        setContext(data);
        applyCafeTheme(data.cafe);

        const saved = getSavedGuestSession(qrToken);
        if (saved?.sessionId) {
          const liveSession = await refreshSession(saved.sessionId);
          if (liveSession) {
            setGuestSession(saved);
          }
        }
      } catch (err) {
        const code = err.response?.data?.code;
        const details = err.response?.data?.details || {};

        if (code === 'LOCATION_REQUIRED' && allowAutoGeoPrompt) {
          const freshCoords = await getBrowserCoords();
          if (freshCoords) {
            setGeoCoords(freshCoords);
            try {
              const retryData = await publicQrApi.getTableContext(qrToken, freshCoords);
              setGeoState(null);
              setContext(retryData);
              applyCafeTheme(retryData.cafe);
              const saved = getSavedGuestSession(qrToken);
              if (saved?.sessionId) {
                const liveSession = await refreshSession(saved.sessionId);
                if (liveSession) setGuestSession(saved);
              }
              return;
            } catch (retryErr) {
              const retryCode = retryErr.response?.data?.code;
              const retryDetails = retryErr.response?.data?.details || {};
              if (retryCode === 'LOCATION_REQUIRED' || retryCode === 'OUTSIDE_CAFE_RADIUS') {
                setGeoState({
                  code: retryCode,
                  message: retryErr.response?.data?.error,
                  ...retryDetails,
                });
                return;
              }
              err = retryErr;
            }
          } else {
            setGeoState({
              code: 'LOCATION_REQUIRED',
              message:
                'Location access is needed to confirm you are inside the cafe before viewing the menu.',
              ...details,
            });
            return;
          }
        }

        if (code === 'LOCATION_REQUIRED' || code === 'OUTSIDE_CAFE_RADIUS') {
          setGeoState({
            code,
            message: err.response?.data?.error,
            ...details,
          });
          return;
        }

        // Allow already-seated guest in an OPEN session to view their bill even if cafe deactivated/expired
        const saved = getSavedGuestSession(qrToken);
        if (saved?.sessionId && (code === 'CAFE_INACTIVE' || code === 'SUBSCRIPTION_EXPIRED')) {
          const graceSession = await refreshSession(saved.sessionId);
          if (graceSession) {
            setContext({
              cafe: graceSession.cafe,
              table: graceSession.table,
              activeSession: graceSession,
              menu: [],
            });
            setGuestSession(saved);
            setActiveTab('orders');
            setLoading(false);
            return;
          }
        }
        if (err.response?.status === 404) {
          clearGuestSession(qrToken);
          setGuestSession(null);
          setSessionData(null);
        }
        setError(err.response?.data?.error || 'This table QR code is invalid or inactive.');
      } finally {
        setLoading(false);
      }
    },
    [qrToken, geoCoords, getBrowserCoords, applyCafeTheme, refreshSession]
  );

  useEffect(() => {
    setLoading(true);
    loadTable();
  }, [loadTable]);

  useEffect(() => {
    if (reconnectCount > 0) {
      loadTable();
      if (guestSession?.sessionId) refreshSession(guestSession.sessionId);
      if (guestSession?.customerId) loadWallet(guestSession.customerId);
    }
  }, [
    reconnectCount,
    loadTable,
    refreshSession,
    loadWallet,
    guestSession?.sessionId,
    guestSession?.customerId,
  ]);

  useEffect(() => {
    if (!socket || !connected) return;
    if (context?.cafe?.id) {
      joinCafe({ cafeId: context.cafe.id });
    }
    if (guestSession?.sessionId) {
      joinSession({ sessionId: guestSession.sessionId });
    }
  }, [socket, connected, context?.cafe?.id, guestSession?.sessionId, joinCafe, joinSession]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleMenuUpdated = async () => {
      try {
        const fresh = await publicQrApi.getTableContext(qrToken);
        setContext(fresh);
      } catch {
        // Ignore transient errors during background refresh
      }
    };

    const handleCafeUpdated = (updatedCafe) => {
      setContext((prev) => (prev ? { ...prev, cafe: { ...prev.cafe, ...updatedCafe } } : prev));
    };

    const handleSessionUpdated = (payload) => {
      if (payload?.type === 'SESSION_CLOSED') {
        clearGuestSession(qrToken);
        setGuestSession(null);
        setSessionData(null);
        setWalletData(null);
        setPoolAlert(null);
        setCart([]);
        setClosedReceipt(payload?.payment || { grandTotal: 0, method: 'SETTLED' });
        return;
      }
      if (guestSession?.sessionId) {
        refreshSession(guestSession.sessionId);
      }
    };

    const handleWalletUpdated = (payload) => {
      if (
        guestSession?.customerId &&
        (!payload?.customerId || payload.customerId === guestSession.customerId)
      ) {
        loadWallet(guestSession.customerId);
      }
    };

    const handlePoolWarning = (payload) => {
      setPoolAlert({
        type: 'warning',
        message: `${payload.remainingMins} minute(s) remaining on your pool table timer!`,
      });
      if (guestSession?.sessionId) refreshSession(guestSession.sessionId);
    };

    const handlePoolExpired = () => {
      setPoolAlert({
        type: 'expired',
        message: 'Prepaid pool time expired — overtime billing is now active.',
      });
      if (guestSession?.sessionId) refreshSession(guestSession.sessionId);
    };

    socket.on('menu_updated', handleMenuUpdated);
    socket.on('cafe_settings_updated', handleCafeUpdated);
    socket.on('session_updated', handleSessionUpdated);
    socket.on('wallet_updated', handleWalletUpdated);
    socket.on('pool_time_warning', handlePoolWarning);
    socket.on('pool_time_expired', handlePoolExpired);

    return () => {
      socket.off('menu_updated', handleMenuUpdated);
      socket.off('cafe_settings_updated', handleCafeUpdated);
      socket.off('session_updated', handleSessionUpdated);
      socket.off('wallet_updated', handleWalletUpdated);
      socket.off('pool_time_warning', handlePoolWarning);
      socket.off('pool_time_expired', handlePoolExpired);
    };
  }, [socket, qrToken, guestSession?.sessionId, guestSession?.customerId, refreshSession, loadWallet]);

  useEffect(() => {
    if (guestSession?.customerId) {
      loadWallet(guestSession.customerId);
    }
  }, [guestSession?.customerId, loadWallet]);

  const handleJoinSession = async ({ name, phone }) => {
    const res = await publicQrApi.startOrJoinSession(qrToken, {
      name,
      phone,
      ...(geoCoords || {}),
    });
    const savedPayload = {
      sessionId: res.session.id,
      customerId: res.customer.id,
      customerName: res.customer.name,
    };
    saveGuestSession(qrToken, savedPayload);
    setGuestSession(savedPayload);
    await refreshSession(res.session.id);
  };

  const handleAddToCart = (line) => {
    const cartKey = [
      line.menuItemId,
      line.menuVariantId || '',
      (line.addonIds || []).join(','),
      line.notes || '',
    ].join('|');

    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey ? { ...item, quantity: item.quantity + line.quantity } : item
        );
      }
      return [...prev, { ...line, cartKey }];
    });
  };

  const handleUpdateCartQty = (cartKey, nextQty) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.cartKey === cartKey ? { ...item, quantity: nextQty } : item))
    );
  };

  const handleRemoveCartItem = (cartKey) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handlePlaceOrder = async () => {
    if (!guestSession?.sessionId || cart.length === 0) return;

    await publicQrApi.placeOrder({
      sessionId: guestSession.sessionId,
      orderedByCustomerId: guestSession.customerId,
      items: cart.map((line) => ({
        menuItemId: line.menuItemId,
        ...(line.menuVariantId && { menuVariantId: line.menuVariantId }),
        quantity: line.quantity,
        addonIds: line.addonIds || [],
        ...(line.notes && { notes: line.notes }),
      })),
    });

    setCart([]);
    await refreshSession(guestSession.sessionId);
    setActiveTab('orders');
  };

  const { categories, categoryCounts } = useMemo(() => {
    const map = new Map();
    const list = context?.menu || [];
    for (const m of list) {
      if (m.category) map.set(m.category, (map.get(m.category) || 0) + 1);
    }
    const countsObj = { ALL: list.length };
    for (const [k, v] of map.entries()) countsObj[k] = v;
    return {
      categories: ['ALL', ...map.keys()],
      categoryCounts: countsObj,
    };
  }, [context?.menu]);

  const filteredMenu = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (context?.menu || []).filter((item) => {
      if (vegOnly && item.dietType !== 'VEG') return false;
      if (quickServeOnly && item.requiresKitchen !== false) return false;
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      if (q) {
        const hay = `${item.name} ${item.description || ''} ${item.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [context?.menu, searchQuery, vegOnly, quickServeOnly, selectedCategory]);

  if (loading) {
    return <PageLoader message="Loading table menu..." />;
  }

  if (geoState) {
    const isSoftBypass = geoState.qrGeofenceMode !== 'STRICT';
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-sm w-full rounded-3xl border border-amber-200 dark:border-amber-900 bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto text-lg font-extrabold">
            GPS
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              {geoState.code === 'OUTSIDE_CAFE_RADIUS'
                ? 'Outside Cafe Ordering Area'
                : 'Confirm You Are at the Cafe'}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {geoState.message ||
                `QR ordering is enabled within ${geoState.geoRadiusMeters || 150}m of this cafe.`}
            </p>
            {geoState.distanceMeters !== undefined && (
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                Detected distance: {geoState.distanceMeters}m (Max: {geoState.geoRadiusMeters || 150}m)
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={retryingGeo}
            onClick={async () => {
              setRetryingGeo(true);
              const fresh = await getBrowserCoords();
              if (fresh) setGeoCoords(fresh);
              await loadTable(fresh, false);
              setRetryingGeo(false);
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-brand text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition"
          >
            {retryingGeo ? 'Checking Location...' : 'Enable Location & Retry'}
          </button>

          {isSoftBypass && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3 space-y-2 text-xs">
              <p className="text-slate-600 dark:text-slate-300">
                Indoor GPS drift on Table <strong>{geoState.tableCode || ''}</strong>? Ask a waiter
                to tap <strong>Unlock QR (2h)</strong>, then tap below.
              </p>
              <button
                type="button"
                disabled={retryingGeo}
                onClick={async () => {
                  setRetryingGeo(true);
                  await loadTable(null, false);
                  setRetryingGeo(false);
                }}
                className="w-full py-2 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Waiter Unlocked? Retry Access
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (error || !context) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-sm w-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-2 shadow-sm">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">Table Unavailable</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {error || 'Unable to load this table QR.'}
          </p>
        </div>
      </div>
    );
  }

  if (closedReceipt) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-sm w-full rounded-3xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900 p-6 text-center space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto text-xl font-bold">
            ✓
          </div>
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Thank you! Your table session has been closed.
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {context?.cafe?.name || 'Cafe'} · Table {context?.table?.tableCode}
            </p>
          </div>
          {Number(closedReceipt.grandTotal || 0) > 0 && (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs space-y-1">
              <div className="text-slate-500">Total Paid ({closedReceipt.method || 'SETTLED'})</div>
              <div className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300">
                ₹{Number(closedReceipt.grandTotal).toFixed(2)}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setClosedReceipt(null);
              setActiveTab('menu');
              loadTable();
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-brand text-white text-sm font-semibold hover:opacity-90 transition"
          >
            Start New Session
          </button>
        </div>
      </div>
    );
  }

  return (
    <CustomerQrLayout
      cafe={context.cafe}
      table={context.table}
      guestName={guestSession?.customerName}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      orderCount={sessionData?.orders?.length || 0}
      billTotal={sessionData?.grandTotal ?? sessionData?.runningFoodTotal ?? 0}
    >
      {!guestSession && (
        <EntryGateModal
          cafe={context.cafe}
          table={context.table}
          activeSession={context.activeSession}
          onSuccess={handleJoinSession}
        />
      )}

      {guestSession && context.cafe?.enablePool !== false && context.table?.type === 'POOL' && (
        <div className="mb-4 space-y-3">
          {(() => {
            const activePoolLog = (sessionData?.poolLogs || []).find((p) => !p.endTime);
            const walletEnabled = context.cafe?.enableWallet !== false;
            return (
              <div className="space-y-2">
                {poolAlert && activePoolLog && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                      poolAlert.type === 'expired'
                        ? 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
                        : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                    }`}
                  >
                    {poolAlert.message}
                  </div>
                )}
                {activePoolLog ? (
                  <PoolTimerBanner
                    poolLog={activePoolLog}
                    hourlyRate={context.table?.hourlyRate}
                    guestName={sessionData?.primaryCustomer?.name || guestSession?.customerName}
                    canControl={false}
                    isGuestView
                  />
                ) : (
                  <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/60 dark:bg-indigo-950/20 px-3.5 py-2.5 text-xs text-indigo-800 dark:text-indigo-200">
                    {walletEnabled
                      ? `Pool Table (₹${Number(context.table?.hourlyRate || 0)}/hr) — Top up your wallet below and ask the Manager at the counter to start your pool timer.`
                      : `Pool Table (₹${Number(context.table?.hourlyRate || 0)}/hr) — Ask the Manager at the counter to start your pool timer (Pay at Desk).`}
                  </div>
                )}
              </div>
            );
          })()}
          {context.cafe?.enableWallet !== false && (
            <QrWalletCard
              qrToken={qrToken}
              cafe={context.cafe}
              table={context.table}
              customerId={guestSession.customerId}
              sessionId={guestSession.sessionId}
              walletData={walletData}
              onWalletRefresh={() => loadWallet(guestSession.customerId)}
            />
          )}
        </div>
      )}

      {activeTab === 'menu' ? (
        <div className="space-y-4">
          <MenuCategoryTabs
            categories={categories}
            categoryCounts={categoryCounts}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            vegOnly={vegOnly}
            onToggleVegOnly={setVegOnly}
            quickServeOnly={quickServeOnly}
            onToggleQuickServe={setQuickServeOnly}
          />

          {filteredMenu.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
              No dishes match your filter right now.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMenu.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  onSelect={setCustomizingItem}
                />
              ))}
            </div>
          )}

          <ItemCustomizeSheet
            item={customizingItem}
            onClose={() => setCustomizingItem(null)}
            onAddToCart={handleAddToCart}
          />

          <CartDrawer
            cart={cart}
            onUpdateQty={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onPlaceOrder={handlePlaceOrder}
          />

          {cart.length === 0 && guestSession && (sessionData?.orders?.length || 0) > 0 && (
            <div className="fixed bottom-4 left-0 right-0 z-30 px-4">
              <div className="max-w-2xl mx-auto">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="w-full rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-3 shadow-xl flex items-center justify-between gap-3 text-sm font-bold hover:opacity-95 transition"
                >
                  <span>
                    {sessionData.orders.length} active order{sessionData.orders.length > 1 ? 's' : ''} on table
                  </span>
                  <span className="rounded-lg bg-teal-500 text-white px-2.5 py-1 text-xs">
                    View Order &amp; Bill · ₹
                    {Number(sessionData?.grandTotal ?? sessionData?.runningFoodTotal ?? 0).toFixed(0)}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : activeTab === 'orders' ? (
        <LiveOrderTracker
          session={sessionData}
          onOpenBill={() => setActiveTab('bill')}
        />
      ) : (
        <CustomerBillView
          session={sessionData}
          onBackToMenu={() => setActiveTab('menu')}
        />
      )}
    </CustomerQrLayout>
  );
}
