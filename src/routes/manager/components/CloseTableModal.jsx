import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  CreditCard,
  Disc,
  Minus,
  Plus,
  Printer,
  Receipt,
  Smartphone,
  Users,
  Wallet,
} from 'lucide-react';
import { publicQrApi } from '../../../api/publicQr.api';
import { ordersApi } from '../../../api/orders.api';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI', icon: Smartphone },
  { id: 'CASH', label: 'Cash', icon: Banknote },
  { id: 'CARD', label: 'Card', icon: CreditCard },
];

export default function CloseTableModal({ target, onClose, onSuccess, onPrintBill }) {
  const [sessionDetails, setSessionDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [method, setMethod] = useState('UPI');

  const [closeAttemptKey, setCloseAttemptKey] = useState('');
  const [discountType, setDiscountType] = useState('FLAT');
  const [discountValue, setDiscountValue] = useState('');
  const [discountReason, setDiscountReason] = useState('');
  const [redeemPoints, setRedeemPoints] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target?.sessionId) {
      setSessionDetails(null);
      setReceipt(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');
    setReceipt(null);
    setMethod('UPI');
    setDiscountType('FLAT');
    setDiscountValue('');
    setDiscountReason('');
    setRedeemPoints('');
    setCloseAttemptKey('');

    publicQrApi
      .getSession(target.sessionId)
      .then((data) => {
        if (!cancelled) setSessionDetails(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.error || 'Failed to load session bill');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [target?.sessionId]);

  const { activeItems, blockingItems } = useMemo(() => {
    const active = [];
    const blocking = [];

    for (const ord of sessionDetails?.orders || []) {
      if (ord.status === 'CANCELLED') continue;

      if (ord.status === 'PENDING_WAITER') {
        for (const item of ord.items || []) {
          blocking.push({
            id: item.id,
            name: item.menuItem?.name || 'Item',
            variant: item.menuVariant?.name || null,
            quantity: item.quantity,
            status: 'PENDING_WAITER',
          });
        }
      }

      for (const item of ord.items || []) {
        if (item.kdsStatus === 'CANCELLED') continue;
        const addonsSum = (item.addons || []).reduce((s, a) => s + Number(a.unitPrice || 0), 0);
        const lineTotal = (Number(item.unitPrice || 0) + addonsSum) * Number(item.quantity || 1);
        active.push({
          id: item.id,
          name: item.menuItem?.name || 'Item',
          variant: item.menuVariant?.name || null,
          quantity: item.quantity,
          kdsStatus: ord.status === 'PENDING_WAITER' ? 'PENDING_WAITER' : item.kdsStatus,
          lineTotal,
        });

        if (ord.status === 'ACCEPTED' && !['SERVED', 'CANCELLED'].includes(item.kdsStatus)) {
          blocking.push({
            id: item.id,
            name: item.menuItem?.name || 'Item',
            variant: item.menuVariant?.name || null,
            quantity: item.quantity,
            status: item.kdsStatus,
          });
        }
      }
    }

    return { activeItems: active, blockingItems: blocking };
  }, [sessionDetails]);

  const rawGrandTotal = Number(
    sessionDetails?.grandTotal ?? sessionDetails?.runningFoodTotal ?? 0
  );
  const numDiscount = Math.max(0, Number(discountValue || 0));
  const discountAmount =
    numDiscount > 0
      ? discountType === 'PERCENT'
        ? Math.round(((rawGrandTotal * Math.min(100, numDiscount)) / 100) * 100) / 100
        : Math.round(Math.min(numDiscount, rawGrandTotal) * 100) / 100
      : 0;
  const afterDiscount = Math.max(0, Math.round((rawGrandTotal - discountAmount) * 100) / 100);
  const availableLoyaltyPts =
    sessionDetails?.customer?.loyaltyPoints ??
    sessionDetails?.primaryCustomer?.loyaltyPoints ??
    0;
  const loyaltyPtValue = Number(sessionDetails?.cafe?.loyaltyPointValueInr || 1);
  const ptsToRedeem = Math.min(availableLoyaltyPts, Math.max(0, Math.floor(Number(redeemPoints || 0))));
  const loyaltyDiscountAmount = Math.min(afterDiscount, Math.round(ptsToRedeem * loyaltyPtValue * 100) / 100);
  const beforeRoundOff = Math.max(0, Math.round((afterDiscount - loyaltyDiscountAmount) * 100) / 100);
  const autoRoundOffEnabled = sessionDetails?.cafe?.enableAutoRoundOff !== false;
  const grandTotal = autoRoundOffEnabled ? Math.round(beforeRoundOff) : beforeRoundOff;
  const roundOffAmount = Math.round((grandTotal - beforeRoundOff) * 100) / 100;

  if (!target) return null;

  const hasBlockingItems = blockingItems.length > 0;
  const activePoolLogs = (sessionDetails?.poolLogs || []).filter((p) => !p.endTime);
  const hasActivePoolTimer = activePoolLogs.length > 0;
  const isBlocked = hasBlockingItems || hasActivePoolTimer;
  const walletMinutes =
    sessionDetails?.customer?.poolWalletMinutes ??
    sessionDetails?.primaryCustomer?.poolWalletMinutes;

  const handleConfirmClose = async (e) => {
    e.preventDefault();
    if (isBlocked) return;
    setError('');
    setSubmitting(true);
    const idempotencyKey =
      closeAttemptKey ||
      (typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `close-${target.sessionId}-${Date.now()}`);
    if (!closeAttemptKey) setCloseAttemptKey(idempotencyKey);
    try {
      const res = await ordersApi.closeSession(target.sessionId, {
        method,
        discountType: numDiscount > 0 ? discountType : undefined,
        discountValue: numDiscount > 0 ? numDiscount : undefined,
        discountReason: discountReason.trim() || undefined,
        redeemLoyaltyPoints: ptsToRedeem > 0 ? ptsToRedeem : undefined,
        idempotencyKey,
      });
      setCloseAttemptKey('');
      setReceipt(res);
      if (onSuccess) await onSuccess(res);
      if (sessionDetails?.cafe?.autoPrintOnClose && onPrintBill) {
        onPrintBill(target.sessionId, { autoTriggerPrint: true });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to close session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={receipt ? 'Bill Settled & Table Closed' : `Close & Settle · ${target.tableLabel}`}
    >
      {receipt ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 p-4 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
            <h3 className="text-base font-bold text-emerald-900 dark:text-emerald-200">
              Payment Recorded ({receipt.payment?.method})
            </h3>
            <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300">
              ₹{Number(receipt.payment?.grandTotal || 0).toFixed(2)}
            </p>
            <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80">
              {target.tableLabel} is now Available for new guests
              {receipt.unmergedTableIds?.length > 0
                ? ` (${receipt.unmergedTableIds.length} merged table unlinked)`
                : ''}
              .
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Guest</span>
              <span className="font-semibold">
                {receipt.session?.primaryCustomer?.name || target.guestName || 'Walk-in Guest'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Food Subtotal</span>
              <span>₹{Number(receipt.breakdown?.foodSubtotal || 0).toFixed(2)}</span>
            </div>
            {Number(receipt.breakdown?.poolTotal || 0) > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">Pool Table Charges</span>
                <span>₹{Number(receipt.breakdown.poolTotal).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">GST (CGST + SGST)</span>
              <span>₹{Number(receipt.breakdown?.taxAmount || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-sm pt-1.5 border-t border-slate-200 dark:border-slate-700">
              <span>Grand Total</span>
              <span>₹{Number(receipt.payment?.grandTotal || 0).toFixed(2)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            {onPrintBill && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => onPrintBill(target.sessionId, { autoTriggerPrint: false })}
              >
                <Printer className="w-4 h-4 mr-1" /> Print Final Receipt
              </Button>
            )}
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : loading ? (
        <div className="py-10 text-center text-xs text-slate-500">Loading itemized bill...</div>
      ) : (
        <form onSubmit={handleConfirmClose} className="space-y-4 max-h-[80vh] overflow-y-auto pr-0.5">
          {error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs">
            <div>
              <span className="text-slate-500">Guest: </span>
              <span className="font-semibold">
                {sessionDetails?.primaryCustomer?.name || target.guestName || 'Walk-in Guest'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {typeof walletMinutes === 'number' && (
                <Badge tone="success">
                  <Wallet className="w-3 h-3 mr-1" /> Wallet: {walletMinutes} mins
                </Badge>
              )}
              <Badge tone="brand">{activeItems.length} item(s)</Badge>
            </div>
          </div>

          {hasActivePoolTimer && (
            <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-900 dark:text-red-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                Stop active Pool timer on {sessionDetails?.table?.tableCode || target.tableLabel} before closing table
              </div>
              <p className="text-[11px] opacity-85">
                The Manager must stop the running pool table timer first so exact minutes and pool charges are finalized.
              </p>
            </div>
          )}

          {hasBlockingItems && (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                Cannot close table yet — unserved or unapproved items remain
              </div>
              <ul className="space-y-1 pl-5 list-disc text-[11px]">
                {blockingItems.map((b) => (
                  <li key={`${b.id}-${b.status}`}>
                    <span className="font-semibold">
                      {b.quantity}x {b.name}
                      {b.variant ? ` (${b.variant})` : ''}
                    </span>{' '}
                    — <span className="uppercase font-semibold">{b.status}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-amber-800 dark:text-amber-300">
                Mark every item as <strong>SERVED</strong> (or cancel with the 4-digit PIN) before settling this table.
              </p>
            </div>
          )}

          {/* Itemized Bill Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto text-xs">
            {activeItems.length === 0 ? (
              <div className="p-4 text-center text-slate-400">
                No billable items on this session (₹0.00).
              </div>
            ) : (
              activeItems.map((item) => (
                <div key={item.id} className="px-3 py-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-semibold">
                      {item.quantity}x {item.name}
                    </span>
                    {item.variant && (
                      <span className="text-slate-400 ml-1">({item.variant})</span>
                    )}
                    <span
                      className={`ml-2 text-[10px] uppercase font-semibold ${
                        item.kdsStatus === 'SERVED' ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      [{item.kdsStatus}]
                    </span>
                  </div>
                  <span className="font-semibold shrink-0">₹{item.lineTotal.toFixed(2)}</span>
                </div>
              ))
            )}
          </div>

          {/* Pool Table Charges */}
          {(sessionDetails?.poolLogs || []).length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 text-xs">
              <div className="font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Disc className="w-3.5 h-3.5 text-emerald-500" />
                Pool Table Charges
              </div>
              {sessionDetails.poolLogs.map((log, idx) => {
                const isRunning = !log.endTime;
                const coveredPrepaid =
                  !isRunning && log.billingMode === 'PREPAID' && Number(log.billedAmount || 0) === 0;
                return (
                  <div key={log.id} className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                    <span>
                      Run #{idx + 1} · {log.billingMode} ({isRunning ? 'Active now' : `${log.actualMinsUsed}m`})
                    </span>
                    <span className="font-semibold">
                      {isRunning
                        ? 'Timer Active'
                        : coveredPrepaid
                          ? '₹0 — Prepaid Wallet'
                          : `₹${Number(log.billedAmount || 0).toFixed(2)}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Subtotal & Tax Totals */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span>Food Subtotal</span>
              <span>₹{Number(sessionDetails?.foodSubtotal || 0).toFixed(2)}</span>
            </div>
            {(sessionDetails?.poolLogs || []).length > 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Pool Table Charges</span>
                <span>₹{Number(sessionDetails?.poolTotal || 0).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-500">
              <span>CGST</span>
              <span>₹{Number(sessionDetails?.cgstAmount || 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>SGST</span>
              <span>₹{Number(sessionDetails?.sgstAmount || 0).toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600 font-medium">
                <span>Discount ({discountType === 'PERCENT' ? `${numDiscount}%` : 'Flat'})</span>
                <span>-₹{discountAmount.toFixed(2)}</span>
              </div>
            )}
            {loyaltyDiscountAmount > 0 && (
              <div className="flex justify-between text-indigo-600 font-medium">
                <span>Loyalty Redeemed ({ptsToRedeem} pts)</span>
                <span>-₹{loyaltyDiscountAmount.toFixed(2)}</span>
              </div>
            )}
            {autoRoundOffEnabled && roundOffAmount !== 0 && (
              <div className="flex justify-between text-slate-500 text-xs">
                <span>Round-Off</span>
                <span>
                  {roundOffAmount > 0 ? `+₹${roundOffAmount.toFixed(2)}` : `-₹${Math.abs(roundOffAmount).toFixed(2)}`}
                </span>
              </div>
            )}
            <div className="flex justify-between text-base font-extrabold pt-2 border-t border-slate-200 dark:border-slate-700">
              <span className="flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-brand" />
                Grand Total
              </span>
              <span className="text-brand">₹{grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {method === 'UPI' &&
            sessionDetails?.upiQrDataUrl &&
            grandTotal > 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-center space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {`Scan Dynamic UPI QR (${sessionDetails.cafe?.upiId})`}
                </p>
                <img
                  src={sessionDetails.upiQrDataUrl}
                  alt="Dynamic UPI QR"
                  className="w-36 h-36 mx-auto rounded-lg border border-slate-200 bg-white p-1"
                />
                <p className="text-[11px] text-slate-500">
                  Exact amount: <strong>₹{grandTotal.toFixed(2)}</strong>
                  {sessionDetails?.receiptNumber && (
                    <span> · Comment: {`Bill ${sessionDetails.receiptNumber}`}</span>
                  )}
                </p>
              </div>
            )}

          {/* Discount & Loyalty Controls */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5 bg-slate-50/50 dark:bg-slate-800/30">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Bill Discount (Optional)
              </span>
              <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setDiscountType('FLAT')}
                  className={`px-2.5 py-1 ${discountType === 'FLAT' ? 'bg-brand text-white' : 'bg-white dark:bg-slate-900 text-slate-600'}`}
                >
                  ₹ Flat
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType('PERCENT')}
                  className={`px-2.5 py-1 ${discountType === 'PERCENT' ? 'bg-brand text-white' : 'bg-white dark:bg-slate-900 text-slate-600'}`}
                >
                  % Off
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder={discountType === 'PERCENT' ? 'e.g. 10 (%)' : 'e.g. 50 (₹)'}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                placeholder="Reason (optional)"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
              />
            </div>

            {sessionDetails?.cafe?.enableLoyalty !== false && availableLoyaltyPts > 0 && (
              <div className="pt-1 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                <span className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">
                  Redeem Loyalty ({availableLoyaltyPts} pts · ₹{loyaltyPtValue}/pt)
                </span>
                <input
                  type="number"
                  min="0"
                  max={availableLoyaltyPts}
                  placeholder="0 pts"
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(e.target.value)}
                  className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-right"
                />
              </div>
            )}
          </div>

          {/* Payment Mode Selector */}
          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Payment Method
            </span>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const active = method === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => {
                      setMethod(pm.id);
                      setCloseAttemptKey('');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border text-xs font-semibold transition ${
                      active
                        ? 'border-brand bg-brand/10 text-brand'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {pm.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            {onPrintBill && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => onPrintBill(target.sessionId, { autoTriggerPrint: false })}
              >
                <Printer className="w-4 h-4 mr-1" /> Pro-Forma Bill
              </Button>
            )}
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={isBlocked || submitting}
            >
              Confirm &amp; Close Table
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
