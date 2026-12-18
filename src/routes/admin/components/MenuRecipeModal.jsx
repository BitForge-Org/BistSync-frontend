import { useEffect, useMemo, useState } from 'react';
import { FlaskConical, Plus, Trash2 } from 'lucide-react';
import { inventoryApi } from '../../../api/inventory.api';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import Modal from '../../../components/ui/Modal';

export default function MenuRecipeModal({ menuItem, onClose, onSaved }) {
  const [inventoryList, setInventoryList] = useState([]);
  const [variants, setVariants] = useState([]);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!menuItem?.id) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([inventoryApi.getInventory(), inventoryApi.getMenuRecipe(menuItem.id)])
      .then(([invRes, recipeRes]) => {
        if (!active) return;
        setInventoryList(invRes?.items || []);
        setVariants(recipeRes?.menuItem?.variants || menuItem.variants || []);
        setRows(
          (recipeRes?.ingredients || []).map((ing) => ({
            inventoryItemId: ing.inventoryItemId,
            menuVariantId: ing.menuVariantId || '',
            quantityUsed: String(ing.quantityUsed),
          }))
        );
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Failed to load dish recipe');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [menuItem?.id]);

  const invById = useMemo(() => {
    const map = new Map();
    for (const item of inventoryList) map.set(item.id, item);
    return map;
  }, [inventoryList]);

  const liveMetrics = useMemo(() => {
    const valid = rows.filter(
      (r) => r.inventoryItemId && Number(r.quantityUsed) > 0 && invById.has(r.inventoryItemId)
    );
    if (valid.length === 0) {
      return { unitFoodCost: 0, marginPercent: null, maxServingsPossible: null };
    }

    const baseRows = valid.filter((r) => !r.menuVariantId);
    const calcRows = baseRows.length > 0 ? baseRows : valid;

    let cost = 0;
    let maxServ = Infinity;
    for (const r of calcRows) {
      const inv = invById.get(r.inventoryItemId);
      const qty = Number(r.quantityUsed);
      cost += qty * Number(inv.costPerUnit || 0);
      const possible = Math.floor(Number(inv.currentStock || 0) / qty);
      if (possible < maxServ) maxServ = possible;
    }

    const defVariant = variants.find((v) => v.isDefault) || variants[0] || null;
    const sellPrice = Number(defVariant ? defVariant.price : menuItem?.basePrice || 0);
    const unitFoodCost = Math.round(cost * 100) / 100;
    const marginPercent =
      sellPrice > 0 ? Math.round(((sellPrice - unitFoodCost) / sellPrice) * 10000) / 100 : null;

    return {
      sellingPrice: sellPrice,
      unitFoodCost,
      marginPercent,
      maxServingsPossible: Number.isFinite(maxServ) ? maxServ : null,
    };
  }, [rows, invById, variants, menuItem?.basePrice]);

  if (!menuItem) return null;

  const addRow = () => {
    setRows((prev) => [
      ...prev,
      {
        inventoryItemId: inventoryList[0]?.id || '',
        menuVariantId: '',
        quantityUsed: '',
      },
    ]);
  };

  const updateRow = (idx, patch) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const removeRow = (idx) => {
    setRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const clean = rows
        .filter((r) => r.inventoryItemId && Number(r.quantityUsed) > 0)
        .map((r) => ({
          inventoryItemId: r.inventoryItemId,
          menuVariantId: r.menuVariantId || null,
          quantityUsed: Number(r.quantityUsed),
        }));
      await inventoryApi.saveMenuRecipe(menuItem.id, clean);
      if (onSaved) await onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save dish recipe');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(menuItem)}
      onClose={onClose}
      title={`Recipe & Food Cost · ${menuItem.name}`}
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div className="py-10 text-center text-xs text-slate-500">Loading recipe &amp; stock...</div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Live Cost & Max Servings Summary */}
          <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs">
            <div>
              <div className="text-slate-500">Unit Food Cost</div>
              <div className="font-extrabold text-sm">₹{liveMetrics.unitFoodCost.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-slate-500">Gross Margin</div>
              <div className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                {liveMetrics.marginPercent !== null ? `${liveMetrics.marginPercent}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Max Servings Left</div>
              <div className="font-extrabold text-sm">
                {liveMetrics.maxServingsPossible !== null ? (
                  <Badge tone={liveMetrics.maxServingsPossible <= 5 ? 'warning' : 'success'}>
                    {liveMetrics.maxServingsPossible} left
                  </Badge>
                ) : (
                  'Untracked'
                )}
              </div>
            </div>
          </div>

          {inventoryList.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30 p-4 text-xs text-amber-800 dark:text-amber-300">
              No raw materials exist yet. Add ingredients in the <strong>Inventory &amp; Stock</strong> tab first.
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-brand" />
                  Ingredients per 1 Serving
                </span>
                <Button type="button" size="sm" variant="secondary" onClick={addRow}>
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Ingredient
                </Button>
              </div>

              {rows.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  No ingredients linked yet (ordering this dish will not deduct inventory).
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {rows.map((row, idx) => {
                    const inv = invById.get(row.inventoryItemId);
                    return (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 text-xs"
                      >
                        <select
                          value={row.inventoryItemId}
                          onChange={(e) => updateRow(idx, { inventoryItemId: e.target.value })}
                          className="sm:col-span-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                        >
                          <option value="">Select ingredient...</option>
                          {inventoryList.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name} ({i.currentStock} {i.unit})
                            </option>
                          ))}
                        </select>

                        {variants.length > 0 ? (
                          <select
                            value={row.menuVariantId}
                            onChange={(e) => updateRow(idx, { menuVariantId: e.target.value })}
                            className="sm:col-span-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                          >
                            <option value="">Base (All)</option>
                            {variants.map((v) => (
                              <option key={v.id} value={v.id}>
                                {v.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="sm:col-span-3 text-[11px] text-slate-400 px-2">
                            Base item
                          </div>
                        )}

                        <div className="sm:col-span-3 flex items-center gap-1">
                          <input
                            type="number"
                            min={0.01}
                            step="0.01"
                            required
                            value={row.quantityUsed}
                            onChange={(e) => updateRow(idx, { quantityUsed: e.target.value })}
                            placeholder="Qty"
                            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5"
                          />
                          <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                            {inv?.unit || ''}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeRow(idx)}
                          className="sm:col-span-1 p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 justify-self-end"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Recipe
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
