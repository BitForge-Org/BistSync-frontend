import { useEffect, useState } from 'react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

export default function MergeSplitTableModal({
  mode, // 'merge' | 'split' | null
  initialPrimaryTable,
  tables,
  onClose,
  onConfirmMerge,
  onConfirmSplit,
}) {
  const [primaryId, setPrimaryId] = useState('');
  const [selectedSourceIds, setSelectedSourceIds] = useState([]);
  const [splitTargetId, setSplitTargetId] = useState('');
  const [moveItemIds, setMoveItemIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setPrimaryId(initialPrimaryTable?.id || '');
    setSelectedSourceIds([]);
    setSplitTargetId(initialPrimaryTable?.mergedChildTables?.[0]?.id || '');
    setMoveItemIds([]);
    setError('');
  }, [mode, initialPrimaryTable]);

  if (!mode) return null;

  const activePrimary = tables.find((t) => t.id === (primaryId || initialPrimaryTable?.id));
  const mergeableCandidates = tables.filter(
    (t) =>
      t.id !== activePrimary?.id &&
      !t.mergedIntoTableId &&
      (t.mergedChildTables?.length || 0) === 0 &&
      (activePrimary?.type === 'POOL' || t.type !== 'POOL')
  );
  const mergedChildren = activePrimary?.mergedChildTables || [];
  const primaryOrderItems =
    activePrimary?.openSession?.orders?.flatMap((o) =>
      (o.items || []).filter((i) => i.kdsStatus !== 'CANCELLED')
    ) || [];

  const toggleSource = (id) => {
    setSelectedSourceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleMoveItem = (id) => {
    setMoveItemIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'merge') {
        await onConfirmMerge({
          primaryTableId: activePrimary.id,
          sourceTableIds: selectedSourceIds,
        });
      } else {
        await onConfirmSplit({
          primaryTableId: activePrimary.id,
          targetTableId: splitTargetId || mergedChildren[0]?.id,
          moveOrderItemIds: moveItemIds,
        });
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Table operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(mode)}
      onClose={onClose}
      title={
        mode === 'merge'
          ? 'Merge Tables Together'
          : `Split Table from ${activePrimary?.tableCode || ''}`
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-xs">
            {error}
          </div>
        )}

        {mode === 'merge' ? (
          <>
            <div>
              <label className="block text-xs font-semibold mb-1">Primary Host Table *</label>
              <select
                required
                value={activePrimary?.id || ''}
                onChange={(e) => {
                  setPrimaryId(e.target.value);
                  setSelectedSourceIds([]);
                }}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="">Select primary table...</option>
                {tables
                  .filter((t) => !t.mergedIntoTableId)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.tableCode} ({t.zone || 'Main Floor'} · {t.seatingCapacity || 4} seats)
                    </option>
                  ))}
              </select>
            </div>

            {activePrimary && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Select Tables to Merge into {activePrimary.tableCode} *
                </label>
                {activePrimary.type !== 'POOL' && (
                  <p className="text-[11px] text-slate-500">
                    Pool tables cannot be merged into a regular table. To combine food &amp; pool, select a Pool table as the Primary Host.
                  </p>
                )}
                {mergeableCandidates.length === 0 ? (
                  <p className="text-xs text-slate-400">No eligible tables available to merge.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto">
                    {mergeableCandidates.map((cand) => {
                      const checked = selectedSourceIds.includes(cand.id);
                      return (
                        <label
                          key={cand.id}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                            checked
                              ? 'border-brand bg-brand/10 font-semibold'
                              : 'border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSource(cand.id)}
                          />
                          <span>
                            {cand.tableCode} ({cand.seatingCapacity || 4}p · {cand.zone || 'Main Floor'})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Table to Unmerge / Split Out *
              </label>
              <select
                required
                value={splitTargetId || mergedChildren[0]?.id || ''}
                onChange={(e) => setSplitTargetId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {mergedChildren.map((child) => (
                  <option key={child.id} value={child.id}>
                    {child.tableCode} ({child.seatingCapacity || 4} seats)
                  </option>
                ))}
              </select>
            </div>

            {primaryOrderItems.length > 0 && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold">
                  Optional: Move Items to Split Table&apos;s Separate Bill
                </label>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {primaryOrderItems.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center justify-between p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={moveItemIds.includes(item.id)}
                          onChange={() => toggleMoveItem(item.id)}
                        />
                        <span>
                          {item.quantity}x {item.menuItem?.name || 'Item'}
                        </span>
                      </div>
                      <span className="text-slate-500">
                        ₹{(item.unitPrice * item.quantity).toFixed(0)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={mode === 'merge' && (!activePrimary || selectedSourceIds.length === 0)}
          >
            {mode === 'merge' ? 'Confirm Merge' : 'Confirm Split'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
