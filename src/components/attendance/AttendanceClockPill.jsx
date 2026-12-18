import { useEffect, useState, useCallback } from 'react';
import { Clock, LogIn, LogOut } from 'lucide-react';
import { attendanceApi } from '../../api/attendance.api';
import { useAuth } from '../../contexts/AuthContext';

const CLOCK_ROLES = ['MANAGER', 'WAITER', 'KITCHEN'];

function formatElapsed(clockInAt) {
  if (!clockInAt) return '0m';
  const mins = Math.max(0, Math.floor((Date.now() - new Date(clockInAt).getTime()) / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function AttendanceClockPill() {
  const { user, cafe } = useAuth();
  const [activeSession, setActiveSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState('');
  const [error, setError] = useState('');

  const enabled = Boolean(user && CLOCK_ROLES.includes(user.role) && cafe?.enableAttendance !== false);

  const loadMe = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    try {
      const data = await attendanceApi.getMe();
      setActiveSession(data.activeSession || null);
      if (data.activeSession?.clockInAt) {
        setElapsed(formatElapsed(data.activeSession.clockInAt));
      }
    } catch {
      // Ignore silent background fetch errors
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  useEffect(() => {
    if (!activeSession?.clockInAt) {
      setElapsed('');
      return undefined;
    }
    setElapsed(formatElapsed(activeSession.clockInAt));
    const timer = setInterval(() => {
      setElapsed(formatElapsed(activeSession.clockInAt));
    }, 30000);
    return () => clearInterval(timer);
  }, [activeSession]);

  if (!enabled || loading) return null;

  const handleClockIn = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await attendanceApi.clockIn();
      setActiveSession(res.attendance);
      window.dispatchEvent(new CustomEvent('attendance-changed'));
    } catch (err) {
      setError(err.response?.data?.error || 'Clock-in failed');
    } finally {
      setBusy(false);
    }
  };

  const handleClockOut = async () => {
    setBusy(true);
    setError('');
    try {
      await attendanceApi.clockOut();
      setActiveSession(null);
      window.dispatchEvent(new CustomEvent('attendance-changed'));
    } catch (err) {
      setError(err.response?.data?.error || 'Clock-out failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      {activeSession ? (
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <Clock className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Clocked in ·</span>
          <span>{elapsed || '0m'}</span>
          {activeSession.status === 'LATE' && (
            <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
              LATE
            </span>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleClockOut}
            className="ml-1 inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-rose-600 shadow-xs hover:bg-rose-50 disabled:opacity-50 dark:bg-slate-900 dark:text-rose-400"
          >
            <LogOut className="h-3 w-3" />
            <span>{busy ? '...' : 'Out'}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={handleClockIn}
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
        >
          <LogIn className="h-3.5 w-3.5" />
          <span>{busy ? 'Clocking in...' : 'Clock In'}</span>
        </button>
      )}
      {error && (
        <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">{error}</span>
      )}
    </div>
  );
}
