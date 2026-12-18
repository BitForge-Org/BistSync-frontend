import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownCircle,
  Banknote,
  CheckCircle2,
  Clock,
  Lock,
  Plus,
  RefreshCw,
  Unlock,
} from 'lucide-react';
import { shiftsApi } from '../../../api/shifts.api';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';

export default function CashShiftPanel({ reloadSignal = 0 }) {
  const [data, setData] = useState({ activeShift: null, liveMetrics: null, history: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [openingFloat, setOpeningFloat] = useState('1000');
  const [openingBusy, setOpeningBusy] = useState(false);

  const [pettyOpen, setPettyOpen] = useState(false);
  const [pettyAmount, setPettyAmount] = useState('');
  const [pettyReason, setPettyReason] = useState('');
  const [pettyBusy, setPettyBusy] = useState(false);

  const [closeOpen, setCloseOpen] = useState(false);
  const [countedCash, setCountedCash] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [closingBusy, setClosingBusy] = useState(false);

  const loadShift = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await shiftsApi.getCurrentShift();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load cash drawer shift');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShift();
  }, [loadShift]);

  useEffect(() => {
    if (reloadSignal > 0) loadShift({ silent: true });
  }, [reloadSignal, loadShift]);

  const handleOpenShift = async (e) => {
    e.preventDefault();
    setOpeningBusy(true);
    setError('');
    try {
      await shiftsApi.openShift(openingFloat);
      await loadShift({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to open shift');
    } finally {
      setOpeningBusy(false);
    }
  };

  const handleAddPettyCash = async (e) => {
    e.preventDefault();
    if (!data.activeShift) return;
    setPettyBusy(true);
    setError('');
    try {
      await shiftsApi.addPettyCash(data.activeShift.id, {
        amount: pettyAmount,
        reason: pettyReason,
      });
      setPettyAmount('');
      setPettyReason('');
      setPettyOpen(false);
      await loadShift({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record petty cash expense');
    } finally {
      setPettyBusy(false);
    }
  };

  const handleCloseShift = async (e) => {
    e.preventDefault();
    if (!data.activeShift) return;
    setClosingBusy(true);
    setError('');
    try {
      await shiftsApi.closeShift(data.activeShift.id, {
        actualCountedCash: countedCash,
        closingNotes,
      });
      setCloseOpen(false);
      setCountedCash('');
      setClosingNotes('');
      await loadShift({ silent: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to close shift');
    } finally {
      setClosingBusy(false);
    }
  };

  const { activeShift, liveMetrics, history } = data;
  const expected = Number(liveMetrics?.expectedCash ?? activeShift?.expectedCash ?? 0);
  const typedCounted = countedCash === '' ? null : Number(countedCash);
  const liveVariance =
    typedCounted !== null && Number.isFinite(typedCounted)
      ? Math.round((typedCounted - expected) * 100) / 100
      : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Cash Drawer &amp; Shift Handover</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track opening cash float, cash sales, cash wallet recharges, petty cash payouts, and shift-end drawer variance.
          </p>
        </div>

        <Button size="sm" variant="secondary" onClick={() => loadShift()} loading={loading}>
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {loading && !activeShift && history.length === 0 ? (
        <div className="py-14 text-center text-xs text-slate-500">Loading cash drawer status...</div>
      ) : !activeShift ? (
        <form
          onSubmit={handleOpenShift}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 max-w-xl"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">No Open Cash Shift</h3>
              <p className="text-xs text-slate-500">
                Count the starting drawer change and open a shift to begin cash reconciliation.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <Input
                label="Opening Cash Float (₹)"
                type="number"
                min={0}
                step="0.01"
                required
                value={openingFloat}
                onChange={(e) => setOpeningFloat(e.target.value)}
                placeholder="e.g., 1000"
              />
            </div>
            <Button type="submit" loading={openingBusy}>
              <Unlock className="w-4 h-4 mr-1" /> Open Cash Shift
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Active Shift Card */}
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge tone="success">SHIFT OPEN</Badge>
                  <span className="text-xs text-slate-500">
                    Opened by <strong>{activeShift.openedByUser?.name}</strong> ·{' '}
                    {new Date(activeShift.openedAt).toLocaleString()}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-xs font-medium text-slate-500">Expected Drawer Cash:</span>
                  <span className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    ₹{expected.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => setPettyOpen(true)}>
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Petty Cash
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setCountedCash(String(expected));
                    setClosingNotes('');
                    setCloseOpen(true);
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Close &amp; Reconcile
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <div className="text-slate-500">Opening Float</div>
                <div className="font-bold text-sm mt-0.5">
                  ₹{Number(liveMetrics?.openingFloat || 0).toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <div className="text-slate-500">+ Cash Bill Sales</div>
                <div className="font-bold text-sm mt-0.5 text-emerald-600 dark:text-emerald-400">
                  +₹{Number(liveMetrics?.cashSales || 0).toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <div className="text-slate-500">+ Cash Wallet Recharges</div>
                <div className="font-bold text-sm mt-0.5 text-emerald-600 dark:text-emerald-400">
                  +₹{Number(liveMetrics?.cashWalletRecharges || 0).toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <div className="text-slate-500">- Petty Cash Paid</div>
                <div className="font-bold text-sm mt-0.5 text-rose-600 dark:text-rose-400">
                  -₹{Number(liveMetrics?.pettyCashTotal || 0).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Petty Cash Expenses during this shift */}
            {(activeShift.pettyCashExpenses || []).length > 0 && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <ArrowDownCircle className="w-3.5 h-3.5 text-rose-500" />
                  Petty Cash Payouts ({activeShift.pettyCashExpenses.length})
                </h4>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {activeShift.pettyCashExpenses.map((exp) => (
                    <div key={exp.id} className="py-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-semibold">{exp.reason}</span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2">
                          by {exp.recordedByUser?.name} ·{' '}
                          {new Date(exp.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <span className="font-bold text-rose-600 dark:text-rose-400 shrink-0">
                        -₹{Number(exp.amount).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Past Shift Handover History */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <Clock className="w-4 h-4 text-brand" />
          <h3 className="text-sm font-bold">Past Shift Handover History</h3>
        </div>

        {history.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No closed cash drawer shifts recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 uppercase">
                  <th className="py-2.5 px-4">Closed At</th>
                  <th className="py-2.5 px-4">Opened / Closed By</th>
                  <th className="py-2.5 px-4 text-right">Float</th>
                  <th className="py-2.5 px-4 text-right">Expected</th>
                  <th className="py-2.5 px-4 text-right">Counted</th>
                  <th className="py-2.5 px-4 text-right">Variance</th>
                  <th className="py-2.5 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {history.map((s) => {
                  const v = Number(s.variance || 0);
                  const tone = v < 0 ? 'danger' : v > 0 ? 'warning' : 'success';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 whitespace-nowrap text-slate-500">
                        {s.closedAt ? new Date(s.closedAt).toLocaleString() : '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold">{s.closedByUser?.name || '—'}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Opened by {s.openedByUser?.name}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">₹{Number(s.openingFloat).toFixed(2)}</td>
                      <td className="py-2.5 px-4 text-right font-semibold">
                        ₹{Number(s.expectedCash).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold">
                        ₹{Number(s.actualCountedCash || 0).toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <Badge tone={tone}>
                          {v === 0
                            ? 'Exact ₹0'
                            : v > 0
                            ? `+₹${v.toFixed(2)} Surplus`
                            : `-₹${Math.abs(v).toFixed(2)} Short`}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-4 text-slate-500 max-w-[200px] truncate">
                        {s.closingNotes || '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Petty Cash Modal */}
      <Modal
        open={pettyOpen}
        onClose={() => setPettyOpen(false)}
        title="Record Petty Cash Payout"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddPettyCash} className="space-y-3">
          <Input
            label="Amount Paid Out (₹)"
            type="number"
            min={0.01}
            step="0.01"
            required
            value={pettyAmount}
            onChange={(e) => setPettyAmount(e.target.value)}
            placeholder="e.g., 300"
          />
          <Input
            label="Reason / Vendor *"
            required
            value={pettyReason}
            onChange={(e) => setPettyReason(e.target.value)}
            placeholder="e.g., Ice blocks or emergency milk delivery"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPettyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={pettyBusy}>
              Save Payout
            </Button>
          </div>
        </form>
      </Modal>

      {/* Close Shift & Reconcile Modal */}
      <Modal
        open={closeOpen}
        onClose={() => setCloseOpen(false)}
        title="Close Cash Shift & Reconcile"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCloseShift} className="space-y-4">
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3.5 text-xs space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">System Expected Cash</span>
              <span className="font-extrabold text-sm">₹{expected.toFixed(2)}</span>
            </div>
          </div>

          <Input
            label="Actual Counted Cash in Drawer (₹)"
            type="number"
            min={0}
            step="0.01"
            required
            value={countedCash}
            onChange={(e) => setCountedCash(e.target.value)}
            placeholder="Count notes & coins in drawer"
          />

          {liveVariance !== null && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between text-xs font-bold ${
                liveVariance < 0
                  ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300'
                  : liveVariance > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Banknote className="w-4 h-4" /> Drawer Variance
              </span>
              <span>
                {liveVariance === 0
                  ? 'Exact Match (₹0.00)'
                  : liveVariance > 0
                  ? `+₹${liveVariance.toFixed(2)} Surplus`
                  : `-₹${Math.abs(liveVariance).toFixed(2)} Shortage`}
              </span>
            </div>
          )}

          <Input
            label="Closing Notes (Optional)"
            value={closingNotes}
            onChange={(e) => setClosingNotes(e.target.value)}
            placeholder="Reason for shortage/surplus or shift handover note"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCloseOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={closingBusy}>
              Confirm &amp; Close Shift
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
