import { useMemo, useState } from 'react';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';

const ACTION_OPTIONS = [
  'CAFE_ONBOARDED',
  'CAFE_UPDATED_BY_SUPER_ADMIN',
  'CAFE_ACTIVATED',
  'CAFE_DEACTIVATED',
  'STAFF_CREATED',
  'STAFF_UPDATED',
  'USER_LOGIN',
  'REFRESH_TOKEN_REUSE_DETECTED',
  'ORDER_ACCEPTED',
  'ORDER_REJECTED',
  'ORDER_CANCELLED',
  'ORDER_ITEMS_EDITED',
  'ITEM_SERVED',
  'TABLES_MERGED',
  'TABLES_SPLIT',
  'TABLE_TRANSFER',
  'TAKEAWAY_ORDER_CREATED',
];

export default function AuditLogViewer({
  logs,
  cafes,
  selectedCafeId,
  selectedAction = '',
  onFilterCafe,
  onFilterAction,
  loading,
}) {
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState(null);

  const visibleLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((log) => {
      const hay = `${log.action} ${log.entityType} ${log.entityId} ${log.actorUser?.name || ''} ${
        log.actorUser?.phone || ''
      } ${log.metadata ? JSON.stringify(log.metadata) : ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [logs, search]);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-200 dark:border-gray-800 space-y-3">
        <div>
          <h2 className="text-base font-semibold">Immutable Security &amp; Operations Audit Trail</h2>
          <p className="text-xs text-gray-500">
            Tracks logins, token reuse alerts, cafe activations, cancellations, transfers, and waiter serves.
          </p>
        </div>

        <SearchFilterBar
          searchValue={search}
          onSearchChange={setSearch}
          placeholder="Search actor, action, entity ID, or metadata..."
          filters={[
            {
              label: 'Cafe',
              value: selectedCafeId,
              onChange: onFilterCafe,
              options: [
                { label: 'All Cafes (Platform-wide)', value: '' },
                ...cafes.map((c) => ({ label: c.name, value: c.id })),
              ],
            },
            ...(onFilterAction
              ? [
                  {
                    label: 'Action',
                    value: selectedAction,
                    onChange: onFilterAction,
                    options: [
                      { label: 'All Actions', value: '' },
                      ...ACTION_OPTIONS.map((act) => ({ label: act, value: act })),
                    ],
                  },
                ]
              : []),
          ]}
          onReset={() => {
            setSearch('');
            onFilterCafe('');
            if (onFilterAction) onFilterAction('');
          }}
        />
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading audit trail...</div>
        ) : visibleLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">No audit records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 text-gray-500 uppercase">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {visibleLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="cursor-pointer hover:bg-gray-50/60 dark:hover:bg-gray-800/40"
                  >
                    <td className="py-3 px-4 whitespace-nowrap text-gray-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        tone={
                          log.action.includes('REUSE') || log.action.includes('DEACTIVATED')
                            ? 'danger'
                            : log.action.includes('ACTIVATED') || log.action.includes('ONBOARDED')
                              ? 'success'
                              : 'neutral'
                        }
                      >
                        {log.action}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      {log.actorUser ? (
                        <span>
                          <strong>{log.actorUser.name}</strong> ({log.actorUser.role})
                        </span>
                      ) : (
                        <span className="text-gray-400">System</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px]">
                      {log.entityType}:{String(log.entityId).slice(0, 8)}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-gray-500 max-w-xs truncate">
                      {log.metadata ? JSON.stringify(log.metadata) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? `Audit Event: ${selectedLog.action}` : 'Audit Event'}
      >
        {selectedLog && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
              <div>
                <span className="text-slate-400 block">Timestamp</span>
                <span className="font-medium">
                  {new Date(selectedLog.createdAt).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Actor</span>
                <span className="font-medium">
                  {selectedLog.actorUser
                    ? `${selectedLog.actorUser.name} (${selectedLog.actorUser.role} · ${selectedLog.actorUser.phone || ''})`
                    : 'System'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Entity</span>
                <span className="font-mono">
                  {selectedLog.entityType}: {selectedLog.entityId}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Cafe ID</span>
                <span className="font-mono">{selectedLog.cafeId || 'Platform-wide'}</span>
              </div>
            </div>

            <div>
              <span className="block font-semibold text-slate-500 mb-1">Payload Metadata</span>
              <pre className="max-h-60 overflow-auto rounded-xl bg-slate-950 p-3 text-[11px] text-emerald-300 font-mono">
                {JSON.stringify(selectedLog.metadata || {}, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
