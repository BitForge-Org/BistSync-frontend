import { useEffect, useState } from 'react';
import { Clock, AlertTriangle, Square } from 'lucide-react';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';

function formatClock(totalSeconds) {
  const abs = Math.max(0, Math.floor(Math.abs(totalSeconds)));
  const hours = Math.floor(abs / 3600);
  const mins = Math.floor((abs % 3600) / 60);
  const secs = abs % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export default function PoolTimerBanner({
  poolLog,
  hourlyRate = 0,
  guestName = '',
  canControl = false,
  isGuestView = false,
  onStop,
  stopping = false,
  compact = false,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!poolLog || poolLog.endTime) return undefined;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [poolLog?.id, poolLog?.endTime]);

  if (!poolLog) return null;

  const isRunning = !poolLog.endTime;
  const isPrepaid = poolLog.billingMode === 'PREPAID';
  const ratePerMin = Number(hourlyRate || 0) / 60;
  const startMs = new Date(poolLog.startTime).getTime();
  const endMs = poolLog.endTime ? new Date(poolLog.endTime).getTime() : nowMs;
  const elapsedSecs = Math.max(0, Math.floor((endMs - startMs) / 1000));
  const elapsedMinsCeil = Math.max(1, Math.ceil(elapsedSecs / 60));

  const allocatedMins = Number(poolLog.allocatedMins || 0);
  const allocatedSecs = allocatedMins * 60;
  const remainingSecs = allocatedSecs - elapsedSecs;
  const isOvertime = isPrepaid && remainingSecs <= 0;
  const isWarning = isPrepaid && remainingSecs > 0 && remainingSecs <= 300;

  const overtimeMinsCeil = isOvertime ? Math.max(0, Math.ceil(Math.abs(remainingSecs) / 60)) : 0;
  const finalBilled = Number(poolLog.billedAmount ?? poolLog.totalCharge ?? 0);
  const liveCharge = isPrepaid
    ? isRunning
      ? overtimeMinsCeil * ratePerMin
      : finalBilled
    : isRunning
      ? elapsedMinsCeil * ratePerMin
      : finalBilled;
  const displayGuest = guestName || poolLog.customer?.name || '';

  let containerClass =
    'border-emerald-200 bg-emerald-50/90 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-100';
  if (!isRunning) {
    containerClass =
      'border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200';
  } else if (isOvertime) {
    containerClass =
      'border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100 animate-pulse';
  } else if (isWarning) {
    containerClass =
      'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100';
  }

  return (
    <div
      className={`rounded-xl border ${compact ? 'px-2.5 py-2' : 'px-3.5 py-3'} transition-colors ${containerClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isOvertime ? (
            <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          ) : (
            <Clock className="w-4 h-4 shrink-0 opacity-80" />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-sm font-bold tracking-tight">
                {isRunning
                  ? isPrepaid
                    ? isOvertime
                      ? `+${formatClock(Math.abs(remainingSecs))} OT`
                      : `${formatClock(remainingSecs)} left`
                    : `${formatClock(elapsedSecs)}`
                  : `${poolLog.actualMinsUsed ?? poolLog.durationMins ?? elapsedMinsCeil}m played`}
              </span>
              <Badge
                tone={
                  isOvertime
                    ? 'danger'
                    : isWarning
                      ? 'warning'
                      : isPrepaid
                        ? 'success'
                        : 'brand'
                }
              >
                {isPrepaid ? `Prepaid ${allocatedMins}m` : 'Postpaid'}
              </Badge>
            </div>
            <p className="text-[11px] opacity-80 mt-0.5 truncate">
              {displayGuest ? `${displayGuest} · ` : ''}
              {isPrepaid
                ? isOvertime
                  ? `Overtime charge: ₹${liveCharge.toFixed(2)}`
                  : isRunning
                    ? 'Running from prepaid wallet'
                    : `Final extra: ₹${liveCharge.toFixed(2)}`
                : `Est. ₹${liveCharge.toFixed(2)} (@ ₹${Number(hourlyRate || 0)}/hr)`}
            </p>
          </div>
        </div>

        {isRunning && canControl && onStop ? (
          <Button
            type="button"
            variant="danger"
            size="sm"
            loading={stopping}
            onClick={() => onStop(poolLog)}
            className="shrink-0"
          >
            <Square className="w-3 h-3 mr-1 fill-current" />
            Stop Timer
          </Button>
        ) : null}
      </div>

      {isRunning && !canControl && isGuestView && (
        <p className="mt-1.5 text-[11px] opacity-75">
          Ask the Manager at the counter when you want to stop or extend your pool table timer.
        </p>
      )}
    </div>
  );
}
