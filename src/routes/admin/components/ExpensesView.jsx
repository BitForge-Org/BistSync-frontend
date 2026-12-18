import { useCallback, useEffect, useState } from 'react';
import { Plus, Receipt, Trash2, AlertCircle } from 'lucide-react';
import { expensesApi } from '../../../api/expenses.api';
import { useAuth } from '../../../contexts/AuthContext';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';

const CATEGORIES = ['INVENTORY', 'RENT', 'UTILITY', 'SALARY_ADVANCE', 'MAINTENANCE', 'OTHER'];
const METHODS = ['CASH', 'UPI', 'BANK', 'CARD'];

const EMPTY_FORM = {
  category: 'INVENTORY',
  amount: '',
  paymentMethod: 'CASH',
  vendorName: '',
  notes: '',
  billDate: new Date().toISOString().slice(0, 10),
  deductFromCashShift: false,
};

export default function ExpensesView() {
  const { user } = useAuth();
  const canDelete = ['OWNER', 'SUPER_ADMIN'].includes(user?.role);

  const [data, setData] = useState({ expenses: [], summary: { totalSpend: 0, cashDrawerSpend: 0, categoryTotals: {} } });
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      const res = await expensesApi.list(params);
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  }, [categoryFilter]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await expensesApi.create({
        category: form.category,
        amount: Number(form.amount),
        paymentMethod: form.paymentMethod,
        vendorName: form.vendorName.trim() || undefined,
        notes: form.notes.trim() || undefined,
        billDate: form.billDate || undefined,
        deductFromCashShift: form.paymentMethod === 'CASH' ? Boolean(form.deductFromCashShift) : false,
      });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      await loadExpenses();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to record expense');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense record?')) return;
    setError('');
    try {
      await expensesApi.remove(id);
      await loadExpenses();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete expense');
    }
  };

  const summary = data.summary || {};
  const categoryTotals = summary.categoryTotals || {};

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Receipt className="h-5 w-5 text-brand" />
            Cafe Expenses
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track rent, utilities, inventory purchases, and salary advances separately from POS sales.
          </p>
        </div>

        <Button
          onClick={() => {
            setForm(EMPTY_FORM);
            setFormError('');
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">Total Spend</p>
          <p className="text-xl font-extrabold mt-1">₹{Number(summary.totalSpend || 0).toFixed(2)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500">From Cash Drawer</p>
          <p className="text-xl font-extrabold mt-1 text-amber-600">
            ₹{Number(summary.cashDrawerSpend || 0).toFixed(2)}
          </p>
        </div>
        {Object.entries(categoryTotals).slice(0, 2).map(([cat, amt]) => (
          <div key={cat} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <p className="text-xs text-slate-500">{cat.replace('_', ' ')}</p>
            <p className="text-xl font-extrabold mt-1">₹{Number(amt || 0).toFixed(2)}</p>
          </div>
        ))}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
            categoryFilter === ''
              ? 'bg-brand text-white border-brand'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          All Categories
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              categoryFilter === cat
                ? 'bg-brand text-white border-brand'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {cat.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Expenses Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Date</th>
                <th className="px-4 py-2.5">Category</th>
                <th className="px-4 py-2.5">Vendor / Notes</th>
                <th className="px-4 py-2.5">Method</th>
                <th className="px-4 py-2.5">Amount</th>
                {canDelete && <th className="px-4 py-2.5 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={canDelete ? 6 : 5} className="px-4 py-6 text-center text-slate-500">
                    Loading expenses...
                  </td>
                </tr>
              ) : data.expenses.length === 0 ? (
                <tr>
                  <td colSpan={canDelete ? 6 : 5} className="px-4 py-6 text-center text-slate-500">
                    No expenses recorded yet.
                  </td>
                </tr>
              ) : (
                data.expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {new Date(exp.billDate || exp.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone="neutral">{exp.category.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <p className="font-medium">{exp.vendorName || '—'}</p>
                      {exp.notes && <p className="text-xs text-slate-500">{exp.notes}</p>}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <Badge tone="info">{exp.paymentMethod}</Badge>
                        {exp.deductFromCashShift && <Badge tone="warning">Drawer</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 font-bold">₹{Number(exp.amount).toFixed(2)}</td>
                    {canDelete && (
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(exp.id)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                          title="Delete expense"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Cafe Expense">
        <form onSubmit={handleCreate} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Payment Method
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Amount (₹) *"
              type="number"
              min="1"
              step="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="500"
            />
            <Input
              label="Bill Date"
              type="date"
              value={form.billDate}
              onChange={(e) => setForm((f) => ({ ...f, billDate: e.target.value }))}
            />
          </div>

          <Input
            label="Vendor / Payee"
            value={form.vendorName}
            onChange={(e) => setForm((f) => ({ ...f, vendorName: e.target.value }))}
            placeholder="e.g. BESCOM / Local Dairy"
          />

          <Input
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Optional details"
          />

          {form.paymentMethod === 'CASH' && (
            <ToggleSwitch
              checked={form.deductFromCashShift}
              onChange={(val) => setForm((f) => ({ ...f, deductFromCashShift: val }))}
              label="Deduct from active Cash Drawer shift"
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Expense'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
