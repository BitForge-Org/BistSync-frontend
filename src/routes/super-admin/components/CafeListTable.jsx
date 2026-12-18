import Badge from '../../../components/ui/Badge';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import SafeImage from '../../../components/ui/SafeImage';

export default function CafeListTable({
  cafes,
  togglingId,
  onToggleStatus,
  onInspectLogs,
  onEditCafe,
}) {
  if (!cafes.length) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-12 text-center">
        <p className="text-gray-500 dark:text-gray-400">
          No cafes onboarded yet. Click &ldquo;Onboard New Cafe&rdquo; to create your first tenant.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-gray-800/50">
              <th className="py-3.5 px-4">Cafe &amp; Branding</th>
              <th className="py-3.5 px-4">Contact &amp; UPI</th>
              <th className="py-3.5 px-4">KDS / Tax</th>
              <th className="py-3.5 px-4">Live Metrics</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-gray-800 text-sm">
            {cafes.map((cafe) => {
              const openSessions = cafe._count?.sessions ?? 0;
              return (
                <tr
                  key={cafe.id}
                  className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition"
                >
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={cafe.logoUrl}
                        alt={cafe.name}
                        kind="cafe"
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: cafe.primaryColor || '#D97706' }}
                        title={`Primary Color: ${cafe.primaryColor}`}
                      />
                      <div>
                        <div className="font-semibold text-gray-900 dark:text-white">
                          {cafe.name}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {cafe.address || 'No address set'} · {cafe.themeMode}
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-4 px-4 text-xs space-y-0.5">
                    <div>{cafe.contactPhone || '—'}</div>
                    <div className="text-gray-500">{cafe.upiId || 'No primary UPI'}</div>
                  </td>

                  <td className="py-4 px-4 text-xs space-y-1">
                    <div>
                      <Badge tone="neutral">{cafe.kdsMode}</Badge>
                    </div>
                    <div className="text-gray-500">
                      GST: {cafe.gstEnabled ? (cafe.taxInclusive ? 'Inclusive' : 'Exclusive') : 'Off'}
                    </div>
                  </td>

                  <td className="py-4 px-4 text-xs text-gray-600 dark:text-gray-300 space-y-0.5">
                    <div>
                      <Badge tone="brand">{cafe.planName || 'PRO'}</Badge>
                      {cafe.planExpiresAt && (
                        <span className="ml-1.5 text-[11px] text-gray-500">
                          exp {new Date(cafe.planExpiresAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <div>
                      Staff: <strong>{cafe._count?.users ?? 0}</strong>/{cafe.maxOperationalUsers ?? 15}{' '}
                      · Tables: <strong>{cafe._count?.tables ?? 0}</strong>/{cafe.maxTables ?? 25}
                    </div>
                    <div>
                      Open Sessions:{' '}
                      <span
                        className={
                          openSessions > 0 ? 'font-semibold text-amber-600' : 'text-gray-400'
                        }
                      >
                        {openSessions}
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2.5">
                      <ToggleSwitch
                        checked={cafe.isActive}
                        disabled={togglingId === cafe.id}
                        onChange={() => onToggleStatus(cafe)}
                      />
                      <Badge tone={cafe.isActive ? 'success' : 'danger'}>
                        {cafe.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </Badge>
                    </div>
                    {!cafe.isActive && openSessions > 0 && (
                      <p className="text-[11px] text-amber-600 mt-1">
                        {openSessions} open session(s) in exit grace
                      </p>
                    )}
                  </td>

                  <td className="py-4 px-4 text-right space-x-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onEditCafe?.(cafe.id)}
                      className="text-xs font-semibold text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onInspectLogs(cafe.id)}
                      className="text-xs font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400 underline"
                    >
                      View Logs
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
