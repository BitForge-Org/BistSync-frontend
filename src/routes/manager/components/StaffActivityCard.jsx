import { useMemo, useState } from 'react';
import { Award, CheckCircle2, RefreshCw, ShieldAlert, Utensils } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';

const ROLE_TONE = {
  OWNER: 'brand',
  MANAGER: 'success',
  WAITER: 'info',
  KITCHEN: 'warning',
};

export default function StaffActivityCard({ activity = [], loading, onRefresh }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activity.filter((row) => {
      if (roleFilter !== 'ALL' && row.role !== roleFilter) return false;
      if (q) {
        const hay = `${row.name} ${row.phone || ''} ${row.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activity, search, roleFilter]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
        Loading staff activity metrics...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Award className="w-4 h-4 text-brand" />
            Staff Shift Accountability &amp; Service Log
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Audited count of orders accepted, dishes served, and PIN cancellations per staff member.
          </p>
        </div>

        {onRefresh && (
          <Button size="sm" variant="secondary" onClick={onRefresh}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        )}
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search staff by name or phone..."
        filters={[
          {
            label: 'Role',
            value: roleFilter,
            onChange: setRoleFilter,
            options: [
              { label: 'All Roles', value: 'ALL' },
              { label: 'Owner', value: 'OWNER' },
              { label: 'Manager', value: 'MANAGER' },
              { label: 'Waiter', value: 'WAITER' },
              { label: 'Kitchen', value: 'KITCHEN' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setRoleFilter('ALL');
        }}
      />

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No staff activity records match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 uppercase">
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4 text-center">Orders Accepted</th>
                  <th className="py-3 px-4 text-center">Items Served</th>
                  <th className="py-3 px-4 text-center">PIN Cancellations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-sm">{row.name}</div>
                      {row.phone && (
                        <div className="text-[11px] font-mono text-slate-400">{row.phone}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge tone={ROLE_TONE[row.role] || 'neutral'}>{row.role}</Badge>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-sky-600 dark:text-sky-400">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {row.ordersAccepted ?? 0}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-emerald-600 dark:text-emerald-400">
                      <span className="inline-flex items-center gap-1">
                        <Utensils className="w-3.5 h-3.5" /> {row.itemsServed ?? 0}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-amber-600 dark:text-amber-400">
                      <span className="inline-flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> {row.pinCancellations ?? 0}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
