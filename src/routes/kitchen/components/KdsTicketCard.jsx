import { Flame, CheckCircle2, Clock, MessageSquareWarning } from 'lucide-react';
import DietIndicator from '../../../components/ui/DietIndicator';
import Button from '../../../components/ui/Button';
import { useElapsedTimer } from '../../../hooks/useElapsedTimer';

const URGENCY_STYLES = {
  normal: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
  warning: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 font-bold',
  critical: 'bg-red-500/20 text-red-700 dark:text-red-300 font-bold animate-pulse',
};

export default function KdsTicketCard({ item, updatingId, onAdvance }) {
  const { formatted, urgency } = useElapsedTimer(item.order?.createdAt);
  const isBusy = updatingId === item.id;
  const isReady = item.kdsStatus === 'READY';
  const isPreparing = item.kdsStatus === 'PREPARING';

  const tableLabel =
    item.order?.session?.table?.tableCode ||
    item.order?.session?.takeawayCode ||
    'TAKEAWAY';
  const isPoolHeader = tableLabel.toLowerCase().startsWith('pool');
  const isTakeawayHeader =
    Boolean(item.order?.session?.isTakeaway) || tableLabel.startsWith('TW');

  const elapsedMins = item.order?.createdAt
    ? Math.max(0, Math.floor((Date.now() - new Date(item.order.createdAt).getTime()) / 60000))
    : 0;
  const agoLabel = elapsedMins < 1 ? 'Just now' : `${elapsedMins}m ago`;

  return (
    <div
      className={`rounded-2xl border p-4 bg-white dark:bg-slate-900 shadow-sm flex flex-col justify-between space-y-3 transition ${
        isReady
          ? 'border-teal-400 ring-1 ring-teal-200/70'
          : isPreparing
            ? 'border-orange-400 ring-1 ring-orange-200/70'
            : 'border-[#E5E7EB] dark:border-slate-800'
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded-lg text-white text-xs font-extrabold tracking-wide ${
              isPoolHeader
                ? 'bg-indigo-600'
                : isTakeawayHeader
                  ? 'bg-orange-600'
                  : 'bg-teal-600'
            }`}
          >
            {tableLabel}
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-mono ${URGENCY_STYLES[urgency]}`}
            title={`Elapsed ${formatted}`}
          >
            <Clock className="w-3 h-3" />
            <span>{agoLabel}</span>
            <span className="opacity-70">({formatted})</span>
          </span>
        </div>

        <div className="flex items-start gap-2 min-w-0">
          <div className="mt-1 shrink-0">
            <DietIndicator dietType={item.menuItem?.dietType} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-base font-extrabold leading-snug text-slate-900 dark:text-white break-words [overflow-wrap:anywhere]">
              {item.quantity}x {item.menuItem?.name}
            </div>
            {item.menuVariant && (
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {item.menuVariant.name}
              </div>
            )}
          </div>
        </div>

        {item.addons?.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {item.addons.map((a) => (
              <span
                key={a.id}
                className="px-2 py-0.5 rounded-md bg-[#F4F6F9] dark:bg-slate-800 text-[11px] font-medium"
              >
                + {a.cafeAddon?.name}
              </span>
            ))}
          </div>
        )}

        {item.notes && (
          <div className="flex items-start gap-1.5 p-2.5 rounded-xl bg-orange-50 dark:bg-orange-950/50 border border-orange-200 dark:border-orange-800/60 text-xs font-semibold text-orange-800 dark:text-orange-200">
            <MessageSquareWarning className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{item.notes}</span>
          </div>
        )}
      </div>

      <div className="pt-1">
        {item.kdsStatus === 'QUEUED' && (
          <Button
            className="w-full py-2.5 text-xs font-bold !bg-orange-600 hover:!bg-orange-700 text-white"
            loading={isBusy}
            onClick={() => onAdvance(item.id, 'PREPARING')}
          >
            <Flame className="w-4 h-4 mr-1.5" /> Start Preparing
          </Button>
        )}

        {item.kdsStatus === 'PREPARING' && (
          <Button
            className="w-full py-2.5 text-xs font-bold !bg-teal-600 hover:!bg-teal-700 text-white"
            loading={isBusy}
            onClick={() => onAdvance(item.id, 'READY')}
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" /> Mark Ready for Pickup
          </Button>
        )}

        {item.kdsStatus === 'READY' && (
          <div className="w-full py-2 px-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-center text-xs font-bold">
            Ready · Waiting for Waiter Pickup
          </div>
        )}
      </div>
    </div>
  );
}
