import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';

const QUICK_REASONS = [
  'Out of stock',
  'Kitchen closing',
  'Duplicate order',
  'Guest changed mind',
];

export default function RejectOrderModal({ order, onClose, onConfirm }) {
  const [reason, setReason] = useState('Out of stock');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (order) {
      setReason('Out of stock');
    }
  }, [order?.id]);

  if (!order) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onConfirm(order, reason.trim() || 'Unavailable / Guest changed mind');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title="Reject Incoming QR Order"
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Order #{order.id?.slice(0, 6)} from{' '}
            <strong>{order.orderedByCustomer?.name || 'Guest'}</strong> will be rejected and the
            guest will be notified immediately.
          </span>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Quick Reason
          </label>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setReason(chip)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition ${
                  reason === chip
                    ? 'border-red-500 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 pt-1">
            Custom Note / Rejection Reason
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Out of stock / Kitchen closing / Guest changed mind"
            autoFocus
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={submitting}>
            Reject Order
          </Button>
        </div>
      </form>
    </Modal>
  );
}
