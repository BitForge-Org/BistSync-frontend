import { useEffect, useMemo, useState, useCallback } from 'react';
import { kdsApi } from '../../api/kds.api';
import { useSocket } from '../../contexts/SocketContext';
import { useSoundAlert } from '../../hooks/useSoundAlert';
import KitchenLayout from './KitchenLayout';
import KdsColumn from './components/KdsColumn';

export default function KitchenPage() {
  const [queueData, setQueueData] = useState({
    kdsMode: 'VEG_NONVEG',
    vegItems: [],
    nonVegItems: [],
  });
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | QUEUED | PREPARING | READY
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const { socket, reconnectCount } = useSocket();
  const { isUnlocked, unlockAudio, playChime } = useSoundAlert();

  const loadQueue = useCallback(async () => {
    setError('');
    try {
      const data = await kdsApi.getItems();
      setQueueData(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load kitchen queue');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
    const timer = setInterval(() => loadQueue(), 10000);
    return () => clearInterval(timer);
  }, [loadQueue]);

  useEffect(() => {
    if (reconnectCount > 0) loadQueue();
  }, [reconnectCount, loadQueue]);

  useEffect(() => {
    if (!socket) return undefined;

    const handleNewOrder = () => {
      playChime('order');
      loadQueue();
    };
    const handleSync = () => loadQueue();

    socket.on('kds_new_order', handleNewOrder);
    socket.on('kds_item_updated', handleSync);
    socket.on('kds_item_cancelled', handleSync);
    socket.on('cafe_settings_updated', handleSync);

    return () => {
      socket.off('kds_new_order', handleNewOrder);
      socket.off('kds_item_updated', handleSync);
      socket.off('kds_item_cancelled', handleSync);
      socket.off('cafe_settings_updated', handleSync);
    };
  }, [socket, playChime, loadQueue]);

  const handleAdvance = async (itemId, nextStatus) => {
    setError('');
    setUpdatingId(itemId);
    try {
      await kdsApi.updateItemStatus(itemId, nextStatus);
      await loadQueue();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update item status');
    } finally {
      setUpdatingId(null);
    }
  };

  const categoryMap = useMemo(() => {
    if (queueData.byCategory && Object.keys(queueData.byCategory).length > 0) {
      return queueData.byCategory;
    }
    return (queueData.items || []).reduce((acc, item) => {
      const cat = item.menuItem?.category || 'General';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(item);
      return acc;
    }, {});
  }, [queueData]);

  const allTickets = useMemo(() => {
    if (queueData.kdsMode === 'VEG_NONVEG') {
      return [...(queueData.vegItems || []), ...(queueData.nonVegItems || [])];
    }
    if (queueData.kdsMode === 'CATEGORY_SPLIT') {
      return Object.values(categoryMap).flat();
    }
    return queueData.items || [];
  }, [queueData, categoryMap]);

  const counts = useMemo(
    () => ({
      ALL: allTickets.length,
      QUEUED: allTickets.filter((i) => i.kdsStatus === 'QUEUED').length,
      PREPARING: allTickets.filter((i) => i.kdsStatus === 'PREPARING').length,
      READY: allTickets.filter((i) => i.kdsStatus === 'READY').length,
    }),
    [allTickets]
  );

  const filterList = (list = []) =>
    statusFilter === 'ALL' ? list : list.filter((i) => i.kdsStatus === statusFilter);

  const filteredCategoryEntries = Object.entries(categoryMap)
    .map(([category, list]) => [category, filterList(list)])
    .filter(([, list]) => statusFilter === 'ALL' || list.length > 0);

  return (
    <KitchenLayout
      kdsMode={queueData.kdsMode}
      totalActive={counts.ALL}
      isSoundUnlocked={isUnlocked}
      onUnlockSound={unlockAudio}
      onRefresh={loadQueue}
    >
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* KDS Status Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 p-2.5 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 shadow-sm">
        {[
          { id: 'ALL', label: 'All Tickets' },
          { id: 'QUEUED', label: 'Queued' },
          { id: 'PREPARING', label: 'Preparing' },
          { id: 'READY', label: 'Ready' },
        ].map((pill) => {
          const active = statusFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                  : 'bg-[#F4F6F9] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70'
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] leading-none ${
                  active
                    ? 'bg-white/20 text-white dark:bg-slate-900/20 dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                }`}
              >
                {counts[pill.id]}
              </span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm text-slate-500">Loading kitchen tickets...</div>
      ) : queueData.kdsMode === 'VEG_NONVEG' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <KdsColumn
            title="Veg Kitchen"
            accentClass="bg-teal-500"
            items={filterList(queueData.vegItems || [])}
            updatingId={updatingId}
            onAdvance={handleAdvance}
          />
          <KdsColumn
            title="Non-Veg Kitchen"
            accentClass="bg-orange-500"
            items={filterList(queueData.nonVegItems || [])}
            updatingId={updatingId}
            onAdvance={handleAdvance}
          />
        </div>
      ) : queueData.kdsMode === 'CATEGORY_SPLIT' ? (
        filteredCategoryEntries.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-2 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              All clear — no active kitchen tickets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Separate category lanes appear here automatically as orders are accepted.
            </p>
          </div>
        ) : (
          <div
            className={`grid grid-cols-1 gap-5 ${
              filteredCategoryEntries.length === 1
                ? ''
                : filteredCategoryEntries.length === 2
                  ? 'lg:grid-cols-2'
                  : 'lg:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {filteredCategoryEntries.map(([category, items]) => (
              <KdsColumn
                key={category}
                title={category}
                accentClass="bg-brand"
                items={items}
                updatingId={updatingId}
                onAdvance={handleAdvance}
              />
            ))}
          </div>
        )
      ) : (
        <KdsColumn
          title="Active Kitchen Queue"
          accentClass="bg-brand"
          items={filterList(queueData.items || [])}
          updatingId={updatingId}
          onAdvance={handleAdvance}
        />
      )}
    </KitchenLayout>
  );
}
