import { useCallback, useEffect, useState } from 'react';
import {
  Clock,
  IndianRupee,
  RefreshCw,
  Search,
  Users,
  Wallet,
} from 'lucide-react';
import { poolApi } from '../../../api/pool.api';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';

const TX_TONE = {
  RECHARGE: 'success',
  DEDUCTION: 'warning',
  ADJUSTMENT: 'info',
};

const STATUS_TONE = {
  APPROVED: 'success',
  PENDING: 'warning',
  REJECTED: 'danger',
};

export default function WalletDashboardView() {
  const [search, setSearch] = useState('');
  const [data, setData] = useState({
    summary: {
      totalWalletMoneyCollected: 0,
      totalMinutesRecharged: 0,
      totalRechargeCount: 0,
      totalOutstandingMinutes: 0,
      playersWithBalanceCount: 0,
    },
    customers: [],
    recentTransactions: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rechargeStatus, setRechargeStatus] = useState('ALL');
  const [recharges, setRecharges] = useState([]);
  const [rechargesLoading, setRechargesLoading] = useState(false);

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadDashboard = useCallback(async (query = '', statusFilter = 'ALL') => {
    setLoading(true);
    setRechargesLoading(true);
    setError('');
    try {
      const [res, rechargeList] = await Promise.all([
        poolApi.getWalletDashboard(query),
        poolApi.getWalletRecharges({ status: statusFilter, search: query }),
      ]);
      setData(res);
      setRecharges(Array.isArray(rechargeList) ? rechargeList : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load wallet dashboard');
    } finally {
      setLoading(false);
      setRechargesLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDashboard(search.trim(), rechargeStatus);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, rechargeStatus, loadDashboard]);

  const openCustomerHistory = async (cust) => {
    setSelectedCustomer({ ...cust, walletTxs: [] });
    setDetailLoading(true);
    try {
      const full = await poolApi.getCustomerWalletByPhone(cust.phone);
      setSelectedCustomer(full);
    } catch {
      // keep basic header if detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSearchKeyDown = (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = search.trim();
    const exact = data.customers.find((c) => c.phone === q);
    const target = exact || (data.customers.length === 1 ? data.customers[0] : null);
    if (target) {
      openCustomerHistory(target);
    } else {
      loadDashboard(q, rechargeStatus);
    }
  };

  const { summary, customers, recentTransactions } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-5 h-5 text-brand" />
            Wallets &amp; Player Ledger
          </h2>
          <p className="text-xs text-slate-500">
            Track prepaid wallet collections, active player minute balances, and transaction history.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search mobile or name & press Enter..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => loadDashboard(search.trim(), rechargeStatus)}
            loading={loading}
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Wallet Money Collected</span>
            <IndianRupee className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            ₹{Number(summary.totalWalletMoneyCollected || 0).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Across {summary.totalRechargeCount || 0} approved recharges
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Minutes Recharged</span>
            <Clock className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.totalMinutesRecharged || 0}m
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Lifetime approved pack minutes</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Outstanding Player Minutes</span>
            <Wallet className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {summary.totalOutstandingMinutes || 0}m
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Unused prepaid pool liability</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Wallet Holders</span>
            <Users className="w-4 h-4 text-brand" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-white">
            {summary.playersWithBalanceCount || 0}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Players with &gt; 0 mins balance</p>
        </div>
      </div>

      {/* Player Balances & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Player Wallet Balances ({customers.length})
            </h3>
            <span className="text-[11px] text-slate-400">Click player for full ledger</span>
          </div>

          {customers.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No matching players found.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {customers.map((cust) => (
                <button
                  key={cust.id}
                  type="button"
                  onClick={() => openCustomerHistory(cust)}
                  className="w-full py-2.5 px-2 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {cust.name}
                    </p>
                    <p className="text-xs font-mono text-slate-500">
                      {cust.phone} · {cust._count?.walletTxs || 0} tx(s)
                    </p>
                  </div>
                  <Badge tone={cust.poolWalletMinutes > 0 ? 'success' : 'neutral'}>
                    {cust.poolWalletMinutes} mins
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Recent Wallet Ledger ({recentTransactions.length})
          </h3>

          {recentTransactions.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No wallet transactions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto">
              {recentTransactions.map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {tx.customer?.name}
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {tx.customer?.phone}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={TX_TONE[tx.type] || 'neutral'}>{tx.type}</Badge>
                      <Badge tone={STATUS_TONE[tx.status] || 'neutral'}>{tx.status}</Badge>
                      {tx.paymentMethod && (
                        <span className="text-[11px] text-slate-500">{tx.paymentMethod}</span>
                      )}
                      {tx.approvedByUser?.name && (
                        <span className="text-[11px] text-slate-400">
                          by {tx.approvedByUser.name}
                        </span>
                      )}
                    </div>
                    {tx.notes && <p className="text-[11px] text-slate-500 truncate">{tx.notes}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {tx.minutes > 0 ? `+${tx.minutes}m` : `${tx.minutes}m`}
                    </div>
                    {Number(tx.amountPaid || 0) > 0 && (
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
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
      </div>

      {/* Dedicated Wallet Recharges List */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Wallet Recharges ({recharges.length})
            </h3>
            <p className="text-[11px] text-slate-500">
              All QR top-up requests and direct counter recharges
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setRechargeStatus(st)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
                  rechargeStatus === st
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {rechargesLoading ? (
          <p className="py-6 text-center text-xs text-slate-500">Loading wallet recharges...</p>
        ) : recharges.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No wallet recharges match this filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-3">Date &amp; Time</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Current Wallet</th>
                  <th className="py-2 pr-3">Credited</th>
                  <th className="py-2 pr-3">Paid</th>
                  <th className="py-2 pr-3">Method</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Approver</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recharges.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => tx.customer && openCustomerHistory(tx.customer)}
                        className="text-left hover:underline"
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {tx.customer?.name}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          {tx.customer?.phone}
                        </div>
                      </button>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={(tx.customer?.poolWalletMinutes || 0) > 0 ? 'success' : 'neutral'}>
                        {tx.customer?.poolWalletMinutes ?? 0}m
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-emerald-600 dark:text-emerald-400">
                      +{tx.minutes}m
                    </td>
                    <td className="py-2.5 pr-3 font-semibold">
                      ₹{Number(tx.amountPaid || 0).toFixed(0)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">
                      {tx.paymentMethod || '—'}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={STATUS_TONE[tx.status] || 'neutral'}>{tx.status}</Badge>
                    </td>
                    <td className="py-2.5 text-slate-500">
                      {tx.approvedByUser?.name || (tx.status === 'PENDING' ? 'Awaiting' : '—')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Player Wallet History Modal */}
      <Modal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={
          selectedCustomer
            ? `${selectedCustomer.name} (${selectedCustomer.phone}) · Wallet History`
            : 'Player Wallet History'
        }
        maxWidth="max-w-xl"
      >
        {selectedCustomer && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/70 px-4 py-3">
              <div>
                <p className="text-xs text-slate-500">Current Prepaid Balance</p>
                <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                  {selectedCustomer.poolWalletMinutes} mins
                </p>
              </div>
              <Badge tone={selectedCustomer.poolWalletMinutes > 0 ? 'success' : 'neutral'}>
                {selectedCustomer.phone}
              </Badge>
            </div>

            {detailLoading ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Loading transaction history...
              </p>
            ) : (selectedCustomer.walletTxs || []).length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                No wallet transactions found for this customer.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                {selectedCustomer.walletTxs.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <Badge tone={TX_TONE[tx.type] || 'neutral'}>{tx.type}</Badge>
                        <Badge tone={STATUS_TONE[tx.status] || 'neutral'}>{tx.status}</Badge>
                        {tx.paymentMethod && (
                          <span className="text-[11px] text-slate-500">{tx.paymentMethod}</span>
                        )}
                      </div>
                      {tx.notes && <p className="text-[11px] text-slate-500">{tx.notes}</p>}
                      <p className="text-[10px] text-slate-400">
                        {new Date(tx.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold">
                        {tx.minutes > 0 ? `+${tx.minutes}m` : `${tx.minutes}m`}
                      </div>
                      {Number(tx.amountPaid || 0) > 0 && (
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          ₹{Number(tx.amountPaid).toFixed(0)}
                        </div>
                      )}
                      <div className="text-[10px] text-slate-400">
                        After: {tx.balanceAfter}m
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
