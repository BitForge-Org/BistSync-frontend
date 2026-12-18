import { useEffect, useState } from 'react';
import { Check, PlusCircle, Wallet, X } from 'lucide-react';
import { poolApi } from '../../../api/pool.api';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import CustomerPhoneTypeahead from '../../../components/ui/CustomerPhoneTypeahead';
import Badge from '../../../components/ui/Badge';

export default function WalletApprovalPanel({ pendingTopups = [], onRefresh }) {
  const [busyId, setBusyId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    minutes: '60',
    amountPaid: '200',
    paymentMethod: 'CASH',
  });
  const [submitting, setSubmitting] = useState(false);
  const [rechargeKey, setRechargeKey] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setRechargeKey('');
  }, [form.phone, form.minutes, form.amountPaid, form.paymentMethod]);

  const handleApprove = async (txId) => {
    setError('');
    setBusyId(txId);
    try {
      await poolApi.approveTopup(txId);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to approve top-up request');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (txId) => {
    setError('');
    setBusyId(txId);
    try {
      await poolApi.rejectTopup(txId, 'Payment not verified');
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reject top-up request');
    } finally {
      setBusyId(null);
    }
  };

  const handleDirectRecharge = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    const idempotencyKey =
      rechargeKey ||
      (typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `recharge-${form.phone}-${Date.now()}`);
    if (!rechargeKey) setRechargeKey(idempotencyKey);
    try {
      const res = await poolApi.directCounterRecharge({
        name: form.name.trim(),
        phone: form.phone.trim(),
        minutes: Number(form.minutes),
        amountPaid: Number(form.amountPaid),
        paymentMethod: form.paymentMethod,
        idempotencyKey,
      });
      setRechargeKey('');
      setNotice(
        `Credited +${form.minutes} mins to ${res.customer?.name || form.phone} (New balance: ${
          res.customer?.poolWalletMinutes ?? 0
        } mins).`
      );
      setForm({ name: '', phone: '', minutes: '60', amountPaid: '200', paymentMethod: 'CASH' });
      if (onRefresh) await onRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Direct recharge failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Pending QR Top-Up Requests */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Wallet className="w-4 h-4 text-brand" />
            Pending QR Wallet Top-Up Requests ({pendingTopups.length})
          </h3>
        </div>

        {pendingTopups.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            No pending guest wallet top-up requests right now.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingTopups.map((tx) => (
              <div
                key={tx.id}
                className="p-3.5 rounded-xl border-2 border-amber-400/70 bg-amber-50/30 dark:bg-slate-800/60 flex items-center justify-between gap-3"
              >
                <div className="space-y-1 text-xs min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {tx.session?.table?.tableCode && (
                      <span className="px-2 py-0.5 rounded bg-brand text-white font-bold text-[11px]">
                        {tx.session.table.tableCode}
                      </span>
                    )}
                    <span className="font-bold truncate">{tx.customer?.name}</span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      ({tx.customer?.phone})
                    </span>
                  </div>
                  <div className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                    <span>
                      +{tx.minutes} Mins · ₹{tx.amountPaid}
                    </span>
                    <Badge tone="neutral">{tx.paymentMethod}</Badge>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === tx.id}
                    onClick={() => handleReject(tx.id)}
                    title="Reject request"
                    className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    loading={busyId === tx.id}
                    onClick={() => handleApprove(tx.id)}
                  >
                    <Check className="w-4 h-4" /> Credit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Direct Counter Top-Up */}
      <form
        onSubmit={handleDirectRecharge}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
      >
        <h3 className="text-sm font-bold flex items-center gap-2">
          <PlusCircle className="w-4 h-4 text-emerald-500" />
          Instant Counter Wallet Recharge
        </h3>

        {notice && (
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <CustomerPhoneTypeahead
            label="Player Phone *"
            required
            phoneValue={form.phone}
            onPhoneChange={(val) => setForm((p) => ({ ...p, phone: val }))}
            onSelectCustomer={(cust) =>
              setForm((p) => ({
                ...p,
                phone: cust.phone,
                name: cust.name || p.name,
              }))
            }
            placeholder="9876543210"
          />
          <Input
            label="Player Name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Rahul"
          />
          <Input
            label="Minutes *"
            type="number"
            min={1}
            step={15}
            required
            value={form.minutes}
            onChange={(e) => setForm((p) => ({ ...p, minutes: e.target.value }))}
          />
          <Input
            label="Amount Paid (₹) *"
            type="number"
            min={0}
            step="0.01"
            required
            value={form.amountPaid}
            onChange={(e) => setForm((p) => ({ ...p, amountPaid: e.target.value }))}
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Method
            </label>
            <select
              value={form.paymentMethod}
              onChange={(e) => setForm((p) => ({ ...p, paymentMethod: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="CARD">Card</option>
            </select>
          </div>
          <Button type="submit" loading={submitting} className="w-full">
            Credit Minutes
          </Button>
        </div>
      </form>
    </div>
  );
}
