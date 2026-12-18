import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  Edit2,
  History,
  IndianRupee,
  PackageX,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { inventoryApi } from '../../../api/inventory.api';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Modal from '../../../components/ui/Modal';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';

const EMPTY_FORM = {
  name: '',
  category: 'General',
  unit: 'GRAM',
  currentStock: '0',
  lowStockThreshold: '100',
  costPerUnit: '0',
  autoDisableMenu: true,
};

const TX_TONE = {
  PURCHASE: 'success',
  ORDER_DEDUCTION: 'info',
  WASTAGE: 'danger',
  ADJUSTMENT: 'warning',
  CANCEL_RESTOCK: 'neutral',
};

export default function InventoryManager({ reloadSignal = 0, onChanged }) {
  const [data, setData] = useState({
    summary: { totalItems: 0, lowStockCount: 0, outOfStockCount: 0, totalValuation: 0 },
    items: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    type: 'PURCHASE',
    quantity: '',
    unitCost: '',
    notes: '',
  });
  const [adjusting, setAdjusting] = useState(false);

  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [ledgerItemFilter, setLedgerItemFilter] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('');
  const [transactions, setTransactions] = useState([]);
  const [ledgerSummary, setLedgerSummary] = useState({ totalWastageLoss: 0, wastageCount: 0 });
  const [ledgerLoading, setLedgerLoading] = useState(false);

  const loadInventory = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await inventoryApi.getInventory();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load inventory');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  useEffect(() => {
    if (reloadSignal > 0) loadInventory({ silent: true });
  }, [reloadSignal, loadInventory]);

  const loadLedger = useCallback(async (itemId = '', txType = '') => {
    setLedgerLoading(true);
    try {
      const res = await inventoryApi.getInventoryTransactions({
        ...(itemId ? { inventoryItemId: itemId } : {}),
        ...(txType ? { type: txType } : {}),
      });
      const rows = Array.isArray(res) ? res : res?.transactions || [];
      setTransactions(rows);
      setLedgerSummary(res?.summary || { totalWastageLoss: 0, wastageCount: 0 });
    } catch {
      setTransactions([]);
      setLedgerSummary({ totalWastageLoss: 0, wastageCount: 0 });
    } finally {
      setLedgerLoading(false);
    }
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setError('');
    setFormOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      category: item.category || 'General',
      unit: item.unit,
      currentStock: String(item.currentStock),
      lowStockThreshold: String(item.lowStockThreshold),
      costPerUnit: String(item.costPerUnit),
      autoDisableMenu: Boolean(item.autoDisableMenu),
    });
    setError('');
    setFormOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        await inventoryApi.updateInventoryItem(editing.id, {
          name: form.name.trim(),
          category: form.category.trim() || 'General',
          unit: form.unit,
          lowStockThreshold: Number(form.lowStockThreshold || 0),
          costPerUnit: Number(form.costPerUnit || 0),
          autoDisableMenu: Boolean(form.autoDisableMenu),
        });
      } else {
        await inventoryApi.createInventoryItem({
          name: form.name.trim(),
          category: form.category.trim() || 'General',
          unit: form.unit,
          currentStock: Number(form.currentStock || 0),
          lowStockThreshold: Number(form.lowStockThreshold || 0),
          costPerUnit: Number(form.costPerUnit || 0),
          autoDisableMenu: Boolean(form.autoDisableMenu),
        });
      }
      setFormOpen(false);
      await loadInventory({ silent: true });
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save raw material');
    } finally {
      setSaving(false);
    }
  };

  const openAdjust = (item, defaultType = 'PURCHASE') => {
    setAdjustTarget(item);
    setAdjustForm({
      type: defaultType,
      quantity: '',
      unitCost: String(item.costPerUnit ?? ''),
      notes: '',
    });
    setError('');
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setAdjusting(true);
    setError('');
    try {
      await inventoryApi.adjustStock(adjustTarget.id, {
        type: adjustForm.type,
        quantity: Number(adjustForm.quantity),
        ...(adjustForm.type === 'PURCHASE' &&
          adjustForm.unitCost !== '' && { unitCost: Number(adjustForm.unitCost) }),
        ...(adjustForm.notes.trim() && { notes: adjustForm.notes.trim() }),
      });
      setAdjustTarget(null);
      await loadInventory({ silent: true });
      onChanged?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update stock level');
    } finally {
      setAdjusting(false);
    }
  };

  const openLedger = (itemId = '') => {
    setLedgerItemFilter(itemId);
    setLedgerTypeFilter('');
    setLedgerOpen(true);
    loadLedger(itemId, '');
  };

  const categories = useMemo(
    () => ['ALL', ...new Set(data.items.map((i) => i.category).filter(Boolean))],
    [data.items]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.items.filter((item) => {
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;
      if (stockFilter === 'LOW_STOCK' && !item.isLowStock) return false;
      if (stockFilter === 'OUT_OF_STOCK' && !item.isOutOfStock) return false;
      if (q) {
        const hay = `${item.name} ${item.category || ''} ${item.unit}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.items, search, catFilter, stockFilter]);

  const { summary } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Boxes className="w-5 h-5 text-brand" />
            Raw Material Inventory &amp; Stock Ledger
          </h2>
          <p className="text-xs text-slate-500">
            Track ingredients in base units (GRAM, ML, PCS), log restocks/wastage, and auto-hide dishes when stock runs out.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => openLedger('')}>
            <History className="w-4 h-4 mr-1" /> Stock Ledger
          </Button>
          <Button size="sm" variant="ghost" onClick={() => loadInventory()} loading={loading}>
            <RefreshCw className="w-4 h-4" />
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-4 h-4 mr-1" /> Add Ingredient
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
            <span>Total Raw Materials</span>
            <Boxes className="w-4 h-4 text-brand" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold">{summary.totalItems}</div>
          <p className="text-[11px] text-slate-400 mt-0.5">Tracked cafe ingredients</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {summary.lowStockCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">At or below reorder threshold</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Out of Stock Items</span>
            <PackageX className="w-4 h-4 text-red-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-red-600 dark:text-red-400">
            {summary.outOfStockCount}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Zero remaining stock</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Inventory Value</span>
            <IndianRupee className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            ₹{Number(summary.totalValuation || 0).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">Stock valuation at cost/unit</p>
        </div>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search raw material name, category, or unit..."
        filters={[
          {
            key: 'category',
            label: 'Category',
            value: catFilter,
            onChange: setCatFilter,
            options: categories.map((c) => ({
              value: c,
              label: c === 'ALL' ? 'All Categories' : c,
            })),
          },
          {
            key: 'stock',
            label: 'Stock Alert',
            value: stockFilter,
            onChange: setStockFilter,
            options: [
              { value: 'ALL', label: 'All Stock' },
              { value: 'LOW_STOCK', label: 'Low Stock Only' },
              { value: 'OUT_OF_STOCK', label: 'Out of Stock' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setCatFilter('ALL');
          setStockFilter('ALL');
        }}
      />

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-500">Loading inventory...</div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-xs text-slate-400">
          {data.items.length === 0
            ? 'No raw materials added yet. Click "Add Ingredient" to start tracking recipe stock.'
            : 'No raw materials match your filter.'}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Ingredient</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Current Stock</th>
                  <th className="py-2.5 px-4 text-right">Threshold</th>
                  <th className="py-2.5 px-4 text-right">Cost / Unit</th>
                  <th className="py-2.5 px-4 text-right">Value</th>
                  <th className="py-2.5 px-4 text-center">Linked Dishes</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">{item.name}</div>
                      <div className="flex flex-wrap items-center gap-1 mt-0.5">
                        {item.isOutOfStock ? (
                          <Badge tone="danger">Out of Stock</Badge>
                        ) : item.isLowStock ? (
                          <Badge tone="warning">Low Stock</Badge>
                        ) : (
                          <Badge tone="success">Healthy</Badge>
                        )}
                        {item.autoDisableMenu && (
                          <span className="text-[10px] text-slate-400">Auto-hide menu</span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-500">{item.category}</td>
                    <td className="py-2.5 px-4 text-right font-extrabold">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-500">
                      {item.lowStockThreshold} {item.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right">₹{Number(item.costPerUnit).toFixed(2)}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                      ₹{Number(item.stockValue).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-center">
                      <Badge tone="neutral">{item.linkedMenuCount}</Badge>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="sm"
                          onClick={() => openAdjust(item, 'PURCHASE')}
                        >
                          + Restock
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => openAdjust(item, 'WASTAGE')}
                          title="Log wastage or manual adjustment"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openLedger(item.id)}
                          title="View stock history"
                        >
                          <History className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(item)}
                          title="Edit ingredient"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Raw Material Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Raw Material'}
      >
        <form onSubmit={handleSaveItem} className="space-y-3.5">
          <Input
            label="Ingredient Name *"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g., Arabica Coffee Beans"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Category"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              placeholder="Dairy, Dry Store, Bakery..."
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Base Unit *
              </label>
              <select
                value={form.unit}
                onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="GRAM">GRAM (g)</option>
                <option value="ML">ML (ml)</option>
                <option value="PCS">PCS (units)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {!editing && (
              <Input
                label={`Opening Stock (${form.unit})`}
                type="number"
                min={0}
                step="0.01"
                value={form.currentStock}
                onChange={(e) => setForm((p) => ({ ...p, currentStock: e.target.value }))}
              />
            )}
            <Input
              label={`Low Alert (${form.unit})`}
              type="number"
              min={0}
              step="0.01"
              value={form.lowStockThreshold}
              onChange={(e) => setForm((p) => ({ ...p, lowStockThreshold: e.target.value }))}
            />
            <Input
              label={`Cost / ${form.unit} (₹)`}
              type="number"
              min={0}
              step="0.01"
              value={form.costPerUnit}
              onChange={(e) => setForm((p) => ({ ...p, costPerUnit: e.target.value }))}
            />
          </div>

          <ToggleSwitch
            checked={form.autoDisableMenu}
            onChange={(val) => setForm((p) => ({ ...p, autoDisableMenu: val }))}
            label="Auto-disable linked menu items when stock runs below recipe quantity"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Ingredient'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Restock / Log Wastage / Manual Adjust Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={adjustTarget ? `Adjust Stock · ${adjustTarget.name}` : 'Adjust Stock'}
      >
        {adjustTarget && (
          <form onSubmit={handleAdjustStock} className="space-y-3.5">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs flex justify-between">
              <span>Current Balance</span>
              <strong className="text-sm">
                {adjustTarget.currentStock} {adjustTarget.unit}
              </strong>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Movement Type *
              </label>
              <select
                value={adjustForm.type}
                onChange={(e) => setAdjustForm((p) => ({ ...p, type: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="PURCHASE">PURCHASE (Restock +)</option>
                <option value="WASTAGE">WASTAGE / Spoilage (-)</option>
                <option value="ADJUSTMENT">Manual Audit ADJUSTMENT (+/-)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label={`Quantity (${adjustTarget.unit}) *`}
                type="number"
                step="0.01"
                required
                value={adjustForm.quantity}
                onChange={(e) => setAdjustForm((p) => ({ ...p, quantity: e.target.value }))}
                placeholder={adjustForm.type === 'ADJUSTMENT' ? 'e.g. 50 or -25' : 'e.g. 500'}
              />
              {adjustForm.type === 'PURCHASE' && (
                <Input
                  label={`Unit Cost / ${adjustTarget.unit} (₹)`}
                  type="number"
                  min={0}
                  step="0.01"
                  value={adjustForm.unitCost}
                  onChange={(e) => setAdjustForm((p) => ({ ...p, unitCost: e.target.value }))}
                />
              )}
            </div>

            <Input
              label={adjustForm.type === 'WASTAGE' ? 'Wastage Reason *' : 'Notes / Invoice Ref'}
              required={adjustForm.type === 'WASTAGE'}
              value={adjustForm.notes}
              onChange={(e) => setAdjustForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder={
                adjustForm.type === 'WASTAGE'
                  ? 'Required: e.g., Milk soured, burnt fries, spilled'
                  : 'e.g., Morning dairy delivery or stock count'
              }
            />

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setAdjustTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" loading={adjusting}>
                Save Stock Movement
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Stock Movement Ledger Modal */}
      <Modal
        open={ledgerOpen}
        onClose={() => setLedgerOpen(false)}
        title="Inventory Stock Movement Ledger"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={ledgerItemFilter}
              onChange={(e) => {
                setLedgerItemFilter(e.target.value);
                loadLedger(e.target.value, ledgerTypeFilter);
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="">All Raw Materials</option>
              {data.items.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.unit})
                </option>
              ))}
            </select>

            <select
              value={ledgerTypeFilter}
              onChange={(e) => {
                setLedgerTypeFilter(e.target.value);
                loadLedger(ledgerItemFilter, e.target.value);
              }}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="">All Movement Types</option>
              <option value="PURCHASE">PURCHASE</option>
              <option value="ORDER_DEDUCTION">ORDER_DEDUCTION</option>
              <option value="WASTAGE">WASTAGE</option>
              <option value="ADJUSTMENT">ADJUSTMENT</option>
            </select>
          </div>

          <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 px-3.5 py-2 flex items-center justify-between text-xs">
            <span className="font-medium text-rose-800 dark:text-rose-200">
              Recorded Wastage & Spoilage Loss ({ledgerSummary.wastageCount} log
              {ledgerSummary.wastageCount === 1 ? '' : 's'})
            </span>
            <span className="font-extrabold text-rose-700 dark:text-rose-300">
              ₹{Number(ledgerSummary.totalWastageLoss || 0).toFixed(2)}
            </span>
          </div>

          {ledgerLoading ? (
            <p className="py-8 text-center text-xs text-slate-500">Loading stock ledger...</p>
          ) : transactions.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No stock movements match this filter.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-96 overflow-y-auto text-xs">
              {transactions.map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {tx.inventoryItem?.name}
                      </span>
                      <Badge tone={TX_TONE[tx.type] || 'neutral'}>{tx.type}</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 truncate">
                      {tx.notes || 'Stock log'} ·{' '}
                      {tx.createdByUser?.name ? `by ${tx.createdByUser.name} · ` : ''}
                      {new Date(tx.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-bold ${
                        tx.quantityChange >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {tx.quantityChange > 0 ? `+${tx.quantityChange}` : tx.quantityChange}{' '}
                      {tx.inventoryItem?.unit}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Bal: {tx.balanceAfter} {tx.inventoryItem?.unit}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
