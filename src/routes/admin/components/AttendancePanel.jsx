import { useCallback, useEffect, useState } from 'react';
import { Clock, Download, RefreshCw, Users, AlertCircle } from 'lucide-react';
import { attendanceApi } from '../../../api/attendance.api';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';

function formatTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString([], { day: '2-digit', month: 'short' });
}

export default function AttendancePanel() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await attendanceApi.getSummary();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load attendance summary');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
    const handler = () => loadSummary();
    window.addEventListener('attendance-changed', handler);
    return () => window.removeEventListener('attendance-changed', handler);
  }, [loadSummary]);

  const handleExportCsv = () => {
    if (!data?.monthlyStaffStats?.length) return;
    const headers = ['Staff Name', 'Role', 'Shifts', 'Total Hours', 'Late Count', 'Auto Closed'];
    const rows = data.monthlyStaffStats.map((s) => [
      `"${String(s.name || '').replace(/"/g, '""')}"`,
      s.role,
      s.shiftsCount,
      s.totalHours,
      s.lateCount,
      s.autoClosedCount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-summary-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
        Loading attendance &amp; roster...
      </div>
    );
  }

  const liveRoster = data?.liveRoster || [];
  const monthlyStats = data?.monthlyStaffStats || [];
  const records = data?.records || [];
  const clockedInCount = liveRoster.filter((s) => s.isClockedIn).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Users className="h-5 w-5 text-brand" />
            Staff Attendance &amp; Roster
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live floor presence ({clockedInCount}/{liveRoster.length} clocked in) and monthly shift hours.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={loadSummary} disabled={loading}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={!monthlyStats.length}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Live Presence Roster */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Live Presence Board
        </h3>
        {liveRoster.length === 0 ? (
          <p className="text-sm text-slate-500">No operational staff found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {liveRoster.map((staff) => (
              <div
                key={staff.id}
                className={`rounded-xl border p-3 flex items-start justify-between gap-2 ${
                  staff.isClockedIn
                    ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-500/30 dark:bg-emerald-500/5'
                    : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/30'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-sm truncate">{staff.name}</span>
                    <Badge tone="neutral">{staff.role}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Shift:{' '}
                    {staff.expectedShiftStart && staff.expectedShiftEnd
                      ? `${staff.expectedShiftStart} – ${staff.expectedShiftEnd}`
                      : 'Flexible'}
                  </p>
                  {staff.activeAttendance && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      In at {formatTime(staff.activeAttendance.clockInAt)}
                    </p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <Badge tone={staff.isClockedIn ? 'success' : 'neutral'}>
                    {staff.isClockedIn ? 'Clocked In' : 'Off Shift'}
                  </Badge>
                  {staff.activeAttendance?.status === 'LATE' && (
                    <Badge tone="warning">LATE</Badge>
                  )}
                  {staff.requireClockInToOperate && (
                    <span className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                      Clock-in gated
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Monthly Hours Summary */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Monthly Staff Hours Summary
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Staff</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Shifts</th>
                <th className="px-4 py-2.5">Total Hours</th>
                <th className="px-4 py-2.5">Late</th>
                <th className="px-4 py-2.5">Auto-Closed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {monthlyStats.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No attendance records in this period.
                  </td>
                </tr>
              ) : (
                monthlyStats.map((s) => (
                  <tr key={s.userId}>
                    <td className="px-4 py-2.5 font-semibold">{s.name}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone="neutral">{s.role}</Badge>
                    </td>
                    <td className="px-4 py-2.5">{s.shiftsCount}</td>
                    <td className="px-4 py-2.5 font-bold">{s.totalHours} hrs</td>
                    <td className="px-4 py-2.5">
                      {s.lateCount > 0 ? <Badge tone="warning">{s.lateCount}</Badge> : '0'}
                    </td>
                    <td className="px-4 py-2.5">
                      {s.autoClosedCount > 0 ? (
                        <Badge tone="danger">{s.autoClosedCount}</Badge>
                      ) : (
                        '0'
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Clock-In / Clock-Out Log */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Recent Clock-In / Out Logs
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Staff</th>
                <th className="px-4 py-2.5">Clock In</th>
                <th className="px-4 py-2.5">Clock Out</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {records.slice(0, 20).map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2 text-xs text-slate-500">{formatDate(r.clockInAt)}</td>
                  <td className="px-4 py-2 font-medium">{r.user?.name || '—'}</td>
                  <td className="px-4 py-2">{formatTime(r.clockInAt)}</td>
                  <td className="px-4 py-2">{formatTime(r.clockOutAt)}</td>
                  <td className="px-4 py-2">
                    <Badge
                      tone={
                        r.status === 'LATE'
                          ? 'warning'
                          : r.status === 'AUTO_CLOSED'
                            ? 'danger'
                            : 'success'
                      }
                    >
                      {r.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
