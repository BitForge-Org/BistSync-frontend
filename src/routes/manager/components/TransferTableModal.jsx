import { useEffect, useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

export default function TransferTableModal({
  open,
  initialFromTable,
  tables,
  onClose,
  onConfirmTransfer,
}) {
  const [fromTableId, setFromTableId] = useState(initialFromTable?.id || '');
  const [toTableId, setToTableId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFromTableId(initialFromTable?.id || '');
      setToTableId('');
      setError('');
    }
  }, [open, initialFromTable]);

  const occupiedTables = tables.filter((t) => t.openSession && !t.mergedIntoTableId);
  const activeFromId = fromTableId || initialFromTable?.id || '';
  const activeFromTable = tables.find((t) => t.id === activeFromId);
  const isFromPool = activeFromTable?.type === 'POOL';
  const availableTargets = tables.filter(
    (t) =>
      t.id !== activeFromId &&
      !t.openSession &&
      !t.mergedIntoTableId &&
      (t.mergedChildTables?.length || 0) === 0 &&
      (!isFromPool || t.type === 'POOL')
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeFromId || !toTableId) return;
    setError('');
    setSubmitting(true);
    try {
      await onConfirmTransfer({
        fromTableId: activeFromId,
        toTableId,
      });
      setToTableId('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to transfer table session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Transfer Active Session to Another Table">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-300 text-xs">
          <ArrowRightLeft className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Moves the guest&apos;s entire active session, running orders, and bill to an available table.
            Pool tables can only transfer to another Pool table; regular tables can transfer/merge into Pool tables.
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-xs">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold mb-1">From Occupied Table *</label>
          <select
            required
            value={activeFromId}
            onChange={(e) => {
              setFromTableId(e.target.value);
              if (toTableId === e.target.value) setToTableId('');
            }}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="">Select occupied table...</option>
            {occupiedTables.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tableCode} ({t.zone || 'Main Floor'} · {t.openSession?.primaryCustomer?.name || 'Guest'})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">To Available Table *</label>
          <select
            required
            value={toTableId}
            onChange={(e) => setToTableId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
          >
            <option value="">Select destination table...</option>
            {availableTargets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tableCode} ({t.zone || 'Main Floor'} · {t.seatingCapacity || 4} seats)
              </option>
            ))}
          </select>
          {availableTargets.length === 0 && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
              {isFromPool
                ? 'No other empty Pool table is available (Pool sessions cannot transfer to Regular tables).'
                : 'No empty unmerged tables are currently available.'}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} disabled={!activeFromId || !toTableId}>
            Confirm Transfer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
