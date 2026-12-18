import { useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  History,
  Plus,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { poolApi } from '../../../../api/pool.api';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import Badge from '../../../../components/ui/Badge';

const RECHARGE_PACKS = [
  { minutes: 60, amount: 200, label: '1 Hour Pack' },
  { minutes: 120, amount: 360, label: '2 Hours (Save ₹40)' },
  { minutes: 180, amount: 500, label: '3 Hours (Best Value)' },
];

const TX_TYPE_LABEL = {
  RECHARGE: 'Recharge',
  DEDUCTION: 'Pool Usage',
  ADJUSTMENT: 'Carry-Forward / Adj.',
};

const TX_STATUS_TONE = {
  APPROVED: 'success',
  PENDING: 'warning',
  REJECTED: 'danger',
};

export default function QrWalletCard({
  qrToken,
  cafe,
  table,
  customerId,
  sessionId,
  walletData,
  onWalletRefresh,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState(RECHARGE_PACKS[0]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [activeUpiPayload, setActiveUpiPayload] = useState(null);
  const [error, setError] = useState('');

  if (!customerId) return null;

  const balanceMins = walletData?.poolWalletMinutes ?? 0;
  const allTxs = walletData?.walletTxs || [];
  const pendingTxs = allTxs.filter((t) => t.status === 'PENDING');

  const handleRequestTopup = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await poolApi.requestQrWalletTopup(qrToken, {
        customerId,
        sessionId,
        minutes: selectedPack.minutes,
        amountPaid: selectedPack.amount,
        paymentMethod,
      });
      setActiveUpiPayload(res);
      if (onWalletRefresh) await onWalletRefresh();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit wallet top-up request');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setActiveUpiPayload(null);
    setError('');
    setModalOpen(false);
  };

  return (
    <>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Pool Minute Wallet
                </span>
                {table?.type === 'POOL' && (
                  <Badge tone="success">₹{table.hourlyRate}/hr</Badge>
                )}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Balance:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {balanceMins} mins
                </strong>
                {pendingTxs.length > 0 && (
                  <span className="ml-2 text-amber-600 dark:text-amber-400 font-medium">
                    · {pendingTxs.length} pending approval
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              <History className="w-3.5 h-3.5" />
              History
              {historyOpen ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> Top Up
            </Button>
          </div>
        </div>

        {historyOpen && (
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <span>Past Wallet Transactions ({allTxs.length})</span>
            </div>
            {allTxs.length === 0 ? (
              <p className="text-xs text-slate-400 py-2 text-center">
                No wallet transactions yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-52 overflow-y-auto">
                {allTxs.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {tx.minutes > 0 ? `+${tx.minutes}m` : `${tx.minutes}m`}{' '}
                          {TX_TYPE_LABEL[tx.type] || tx.type}
                        </span>
                        <Badge tone={TX_STATUS_TONE[tx.status] || 'neutral'}>
                          {tx.status}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {tx.notes || tx.paymentMethod || 'Wallet activity'} ·{' '}
                        {new Date(tx.createdAt).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      {Number(tx.amountPaid || 0) > 0 && (
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          ₹{Number(tx.amountPaid).toFixed(0)}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400">
                        Bal: {tx.balanceAfter}m
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={resetAndClose} title="Top Up Pool Minute Wallet">
        {activeUpiPayload ? (
          <div className="space-y-4 text-center py-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 flex items-center justify-center mx-auto">
              <Clock className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-base">Top-Up Request Sent to Counter</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeUpiPayload.transaction?.minutes} mins (₹
                {activeUpiPayload.transaction?.amountPaid}) will be credited as soon as staff
                confirms payment.
              </p>
            </div>

            {activeUpiPayload.upiUri ? (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
                <p className="text-xs font-semibold">
                  Pay via UPI{cafe?.upiId ? ` (${cafe.upiId})` : ''}
                </p>
                <a
                  href={activeUpiPayload.upiUri}
                  className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-brand text-white text-xs font-bold hover:opacity-90 transition"
                >
                  <Smartphone className="w-4 h-4" /> Open UPI App to Pay ₹
                  {activeUpiPayload.transaction?.amountPaid}
                </a>
                <p className="text-[11px] text-slate-400">
                  After paying, show confirmation to the counter or waiter for instant credit.
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300">
                Pay ₹{activeUpiPayload.transaction?.amountPaid} at the counter for instant approval.
              </div>
            )}

            <Button variant="ghost" className="w-full" onClick={resetAndClose}>
              <CheckCircle2 className="w-4 h-4" /> Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleRequestTopup} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-xs">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Select Minute Pack
              </label>
              <div className="grid grid-cols-1 gap-2">
                {RECHARGE_PACKS.map((pack) => {
                  const selected = selectedPack.minutes === pack.minutes;
                  return (
                    <button
                      key={pack.minutes}
                      type="button"
                      onClick={() => setSelectedPack(pack)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition ${
                        selected
                          ? 'border-brand bg-brand/10 font-semibold'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold">{pack.minutes} Minutes</div>
                        <div className="text-[11px] text-slate-500">{pack.label}</div>
                      </div>
                      <span className="text-sm font-extrabold text-brand">₹{pack.amount}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Payment Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('UPI')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    paymentMethod === 'UPI'
                      ? 'border-brand bg-brand/10 text-brand'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Smartphone className="w-4 h-4" /> Pay via UPI
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 ${
                    paymentMethod === 'CASH'
                      ? 'border-brand bg-brand/10 text-brand'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Banknote className="w-4 h-4" /> Cash at Counter
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={resetAndClose}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Request {selectedPack.minutes} Mins (₹{selectedPack.amount})
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
}
