import { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Flame,
  IndianRupee,
  LayoutGrid,
  Printer,
  Receipt,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { ordersApi } from '../../../api/orders.api';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';

const METHOD_COLORS = {
  UPI: 'bg-brand',
  CASH: 'bg-emerald-500',
  CARD: 'bg-sky-500',
};

export default function OperationsDashboard({
  stats,
  redFlags = null,
  loading,
  onRefresh,
  onPrintBill,
}) {
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundForm, setRefundForm] = useState({ amount: '', reason: '', pin: '' });
  const [refundBusy, setRefundBusy] = useState(false);
  const [refundError, setRefundError] = useState('');

  const handleConfirmRefund = async (e) => {
    e.preventDefault();
    if (!refundTarget) return;
    setRefundError('');
    setRefundBusy(true);
    try {
      await ordersApi.refundSession(refundTarget.id, refundForm);
      setRefundTarget(null);
      if (onRefresh) await onRefresh();
    } catch (err) {
      setRefundError(err.response?.data?.error || 'Failed to process refund');
    } finally {
      setRefundBusy(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-xs text-slate-500">
        Loading live operations &amp; revenue metrics...
      </div>
    );
  }

  const data = stats || {
    todayRevenue: 0,
    todayTaxCollected: 0,
    todayCompletedSessions: 0,
    activeTablesCount: 0,
    totalTablesCount: 0,
    openTakeawaysCount: 0,
    pendingApprovalsCount: 0,
    activeKdsItemsCount: 0,
    paymentBreakdown: { CASH: 0, UPI: 0, CARD: 0 },
    topSellingItems: [],
    recentClosedSessions: [],
  };

  const totalPaymentsSum =
    Number(data.paymentBreakdown?.UPI || 0) +
    Number(data.paymentBreakdown?.CASH || 0) +
    Number(data.paymentBreakdown?.CARD || 0);

  const kpiCards = [
    {
      label: "Today's Revenue",
      value: `₹${Number(data.todayRevenue || 0).toFixed(0)}`,
      sub: `GST collected: ₹${Number(data.todayTaxCollected || 0).toFixed(2)}`,
      icon: IndianRupee,
      tone: 'text-emerald-600 bg-emerald-500/10',
    },
    {
      label: 'Active Tables',
      value: `${data.activeTablesCount} / ${data.totalTablesCount}`,
      sub: `${data.openTakeawaysCount} active takeaway(s)`,
      icon: LayoutGrid,
      tone: 'text-brand bg-brand/10',
    },
    {
      label: 'Completed Bills Today',
      value: data.todayCompletedSessions,
      sub: 'Settled tables & takeaways',
      icon: CheckCircle2,
      tone: 'text-sky-600 bg-sky-500/10',
    },
    {
      label: 'Pending / Kitchen Queue',
      value: `${data.pendingApprovalsCount} / ${data.activeKdsItemsCount}`,
      sub: 'Waiter approvals / KDS items',
      icon: data.pendingApprovalsCount > 0 ? BellRing : Flame,
      tone: 'text-amber-600 bg-amber-500/10',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Operations &amp; Revenue Overview</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live daily revenue, table occupancy, payment split, and best-selling menu items.
          </p>
        </div>

        {onRefresh && (
          <Button size="sm" variant="secondary" onClick={onRefresh} loading={loading}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </Button>
        )}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-start justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className="text-2xl font-extrabold tracking-tight">{card.value}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{card.sub}</div>
              </div>
              <div className={`p-2.5 rounded-xl shrink-0 ${card.tone}`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Payment Mode Split + Top Selling Items */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Payment Mode Split */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Receipt className="w-4 h-4 text-brand" />
              Payment Mode Split (Today)
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              Total ₹{totalPaymentsSum.toFixed(0)}
            </span>
          </div>

          {/* Stacked Bar */}
          <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
            {totalPaymentsSum > 0 &&
              ['UPI', 'CASH', 'CARD'].map((m) => {
                const amt = Number(data.paymentBreakdown?.[m] || 0);
                const pct = (amt / totalPaymentsSum) * 100;
                if (pct <= 0) return null;
                return (
                  <div
                    key={m}
                    style={{ width: `${pct}%` }}
                    className={`${METHOD_COLORS[m]} transition-all duration-300`}
                    title={`${m}: ₹${amt.toFixed(2)} (${pct.toFixed(1)}%)`}
                  />
                );
              })}
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            {['UPI', 'CASH', 'CARD'].map((m) => {
              const amt = Number(data.paymentBreakdown?.[m] || 0);
              const pct = totalPaymentsSum > 0 ? ((amt / totalPaymentsSum) * 100).toFixed(0) : 0;
              return (
                <div
                  key={m}
                  className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5"
                >
                  <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                    <span className={`w-2.5 h-2.5 rounded-full ${METHOD_COLORS[m]}`} />
                    {m}
                  </div>
                  <div className="text-sm font-bold mt-1">₹{amt.toFixed(0)}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{pct}%</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Selling Items */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Top Selling Items Today
          </h3>

          {(data.topSellingItems || []).length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No items sold yet today.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {data.topSellingItems.map((item, idx) => (
                <div key={item.menuItemId} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{item.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.category}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold">{item.quantitySold} sold</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      ₹{Number(item.revenue).toFixed(0)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Closed Bills Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-bold">Recent Closed Bills</h3>
        </div>

        {(data.recentClosedSessions || []).length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No closed bills recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-slate-500 uppercase">
                  <th className="py-2.5 px-4">Table / Code</th>
                  <th className="py-2.5 px-4">Guest</th>
                  <th className="py-2.5 px-4">Method</th>
                  <th className="py-2.5 px-4 text-right">Tax</th>
                  <th className="py-2.5 px-4 text-right">Grand Total</th>
                  <th className="py-2.5 px-4 text-right">Closed At</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {data.recentClosedSessions.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-bold">{bill.tableCode}</td>
                    <td className="py-2.5 px-4">{bill.customerName}</td>
                    <td className="py-2.5 px-4">
                      <Badge tone="neutral">{bill.paymentMethod || 'N/A'}</Badge>
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-500">
                      ₹{Number(bill.taxAmount || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{Number(bill.grandTotal || 0).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {bill.closedAt ? new Date(bill.closedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {onPrintBill && (
                          <button
                            type="button"
                            onClick={() => onPrintBill(bill.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Print tax invoice"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setRefundTarget(bill);
                            setRefundForm({
                              amount: String(Number(bill.grandTotal || 0)),
                              reason: '',
                              pin: '',
                            });
                            setRefundError('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Issue PIN refund"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Refund
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Owner Loss Prevention & Red-Flag Audit Feed */}
      {redFlags && (
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-3 border-b border-rose-100 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Loss Prevention &amp; Red Flags
              </h3>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <Badge tone="danger">
                Shift Variances: {redFlags.summary?.shiftVarianceCount || 0}
              </Badge>
              <Badge tone="warning">
                PIN Cancels: {redFlags.summary?.pinCancelCount || 0}
              </Badge>
              <Badge tone="warning">
                Wastage: {redFlags.summary?.wastageCount || 0}
              </Badge>
              <Badge tone="neutral">
                Rejected Top-Ups: {redFlags.summary?.rejectedWalletCount || 0}
              </Badge>
            </div>
          </div>

          {(redFlags.alerts || []).length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              Clean audit trail — zero drawer variances, PIN cancellations, or wastage flags recorded.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto text-xs">
              {redFlags.alerts.map((flag) => (
                <div key={flag.id} className="px-4 py-2.5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <AlertTriangle
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        flag.severity === 'HIGH'
                          ? 'text-rose-500'
                          : flag.severity === 'MEDIUM'
                          ? 'text-amber-500'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-white">{flag.title}</span>
                        <Badge
                          tone={
                            flag.severity === 'HIGH'
                              ? 'danger'
                              : flag.severity === 'MEDIUM'
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {flag.category.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {flag.description} · by {flag.actorName}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                    {new Date(flag.occurredAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={Boolean(refundTarget)}
        onClose={() => setRefundTarget(null)}
        title={`PIN Refund · ${refundTarget?.tableCode || ''}`}
      >
        <form onSubmit={handleConfirmRefund} className="space-y-3">
          {refundError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {refundError}
            </div>
          )}
          <Input
            label="Refund Amount (₹) *"
            type="number"
            min="1"
            step="0.01"
            required
            value={refundForm.amount}
            onChange={(e) => setRefundForm((f) => ({ ...f, amount: e.target.value }))}
          />
          <Input
            label="Refund Reason *"
            required
            placeholder="e.g. Wrong item billed / Customer complaint"
            value={refundForm.reason}
            onChange={(e) => setRefundForm((f) => ({ ...f, reason: e.target.value }))}
          />
          <Input
            label="4-Digit Staff PIN *"
            type="password"
            maxLength={4}
            required
            placeholder="****"
            value={refundForm.pin}
            onChange={(e) => setRefundForm((f) => ({ ...f, pin: e.target.value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRefundTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={refundBusy}>
              {refundBusy ? 'Processing...' : 'Confirm Refund'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
