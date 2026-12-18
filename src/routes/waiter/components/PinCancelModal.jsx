import { useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';

export default function PinCancelModal({ target, onClose, onConfirm }) {
  const [pin, setPin] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setPin('');
    setCancelReason('');
    setError('');
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onConfirm({ pin: pin.trim(), cancelReason: cancelReason.trim() });
      setPin('');
      setCancelReason('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid PIN or cancellation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(target)} onClose={onClose} title={`Cancel ${target.label}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            4-digit manager/staff cancel PIN is required. This cancellation is permanently logged in the audit trail.
          </span>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-xs">
            {error}
          </div>
        )}

        <Input
          label="4-Digit Staff PIN *"
          type="password"
          inputMode="numeric"
          maxLength={4}
          pattern="\d{4}"
          required
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
          placeholder="••••"
        />

        <Input
          label="Cancellation Reason *"
          required
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="e.g., Guest changed order, item out of stock"
        />

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>
            Keep Item
          </Button>
          <Button type="submit" variant="danger" loading={submitting}>
            Confirm Cancellation
          </Button>
        </div>
      </form>
    </Modal>
  );
}
