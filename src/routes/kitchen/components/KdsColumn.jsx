import KdsTicketCard from './KdsTicketCard';

export default function KdsColumn({ title, accentClass = 'bg-slate-500', items, updatingId, onAdvance }) {
  return (
    <section className="min-w-0 bg-white/75 dark:bg-slate-900/50 rounded-3xl border border-[#E5E7EB] dark:border-slate-800 p-4 flex flex-col space-y-3 min-h-[65vh] shadow-sm">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${accentClass}`} />
          <h2 className="font-bold text-sm uppercase tracking-wider">{title}</h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold">
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-xs text-slate-400 py-12">
          All caught up in {title}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {items.map((item) => (
            <KdsTicketCard
              key={item.id}
              item={item}
              updatingId={updatingId}
              onAdvance={onAdvance}
            />
          ))}
        </div>
      )}
    </section>
  );
}
