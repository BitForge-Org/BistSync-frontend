import { CheckCircle2, Disc, Flame, LayoutGrid } from 'lucide-react';

export default function ManagerLiveStats({
  floorTables = [],
  takeawaySessions = [],
}) {
  const unmerged = floorTables.filter((t) => !t.mergedIntoTableId);
  const totalTables = unmerged.length;
  const totalSeats = floorTables.reduce((sum, t) => sum + (t.seatingCapacity || 4), 0);

  const occupiedTables = unmerged.filter((t) => t.state !== 'FREE' || Boolean(t.openSession));
  const availableTables = unmerged.filter((t) => t.state === 'FREE' && !t.openSession);
  const poolTables = unmerged.filter((t) => t.type === 'POOL');
  const poolRunning = poolTables.filter((t) =>
    (t.openSession?.poolLogs || []).some((p) => !p.endTime)
  );

  const cards = [
    {
      label: 'Total Tables',
      value: totalTables,
      sub: `${totalSeats} total seats`,
      icon: LayoutGrid,
      tone: 'text-slate-700 bg-slate-100 dark:text-slate-200 dark:bg-slate-800',
    },
    {
      label: 'Occupied',
      value: occupiedTables.length,
      sub: `${takeawaySessions.length} active takeaway(s)`,
      icon: Flame,
      tone: 'text-orange-600 bg-orange-500/15 dark:text-orange-400',
    },
    {
      label: 'Available',
      value: availableTables.length,
      sub: 'Ready for walk-in or QR',
      icon: CheckCircle2,
      tone: 'text-teal-600 bg-teal-500/15 dark:text-teal-400',
    },
    {
      label: 'Pool Active',
      value: `${poolRunning.length} / ${poolTables.length}`,
      sub: 'Live running pool timers',
      icon: Disc,
      tone: 'text-indigo-600 bg-indigo-500/15 dark:text-indigo-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center gap-3 shadow-sm"
          >
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${card.tone}`}>
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-extrabold leading-tight text-slate-900 dark:text-white">
                {card.value}
              </div>
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {card.label}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {card.sub}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
