import { useEffect, useState } from 'react';
import { Minus, Plus, Save, Trash2 } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import DietIndicator from '../../../components/ui/DietIndicator';

export default function EditOrderDrawer({
  target, // { order, tableLabel } | null
  menu = [],
  onClose,
  onSave,
}) {
  const [editedExisting, setEditedExisting] = useState([]);
  const [addedLines, setAddedLines] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [addQty, setAddQty] = useState(1);
  const [addNotes, setAddNotes] = useState('');
  const [pin, setPin] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target?.order) return;
    const activeItems = (target.order.items || []).filter((i) => i.kdsStatus !== 'CANCELLED');
    setEditedExisting(
      activeItems.map((i) => ({
        orderItemId: i.id,
        name: i.menuItem?.name || 'Item',
        dietType: i.menuItem?.dietType || 'VEG',
        variantName: i.menuVariant?.name || null,
        quantity: i.quantity,
        notes: i.notes || '',
        origQty: i.quantity,
        origNotes: i.notes || '',
      }))
    );
    setAddedLines([]);
    setSelectedItemId(menu[0]?.id || '');
    setAddQty(1);
    setAddNotes('');
    setPin('');
    setReason('');
    setError('');
  }, [target, menu]);

  const activeMenu = menu.find((m) => m.id === selectedItemId) || menu[0] || null;

  useEffect(() => {
    if (!activeMenu) {
      setSelectedVariantId('');
      return;
    }
    const defVar =
      activeMenu.variants?.find((v) => v.isDefault) || activeMenu.variants?.[0] || null;
    setSelectedVariantId(defVar?.id || '');
  }, [activeMenu?.id]);

  if (!target) return null;

  const hasAcceptedReduction =
    target.order?.status === 'ACCEPTED' &&
    editedExisting.some((i) => Number(i.quantity) < Number(i.origQty));

  const updateExistingField = (orderItemId, key, val) => {
    setEditedExisting((prev) =>
      prev.map((row) => (row.orderItemId === orderItemId ? { ...row, [key]: val } : row))
    );
  };

  const handleAppendNew = () => {
    if (!activeMenu) return;
    const variant = activeMenu.variants?.find((v) => v.id === selectedVariantId) || null;
    setAddedLines((prev) => [
      ...prev,
      {
        tempId: `${Date.now()}-${Math.random()}`,
        menuItemId: activeMenu.id,
        name: activeMenu.name,
        dietType: activeMenu.dietType,
        menuVariantId: variant?.id || null,
        variantName: variant?.name || null,
        unitPrice: variant ? variant.price : activeMenu.basePrice,
        quantity: addQty,
        notes: addNotes.trim(),
      },
    ]);
    setAddQty(1);
    setAddNotes('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const updateItems = editedExisting
      .filter((i) => i.quantity !== i.origQty || i.notes !== i.origNotes)
      .map((i) => ({
        orderItemId: i.orderItemId,
        quantity: Number(i.quantity),
        notes: i.notes,
      }));

    const addItems = addedLines.map((a) => ({
      menuItemId: a.menuItemId,
      ...(a.menuVariantId && { menuVariantId: a.menuVariantId }),
      quantity: Number(a.quantity),
      ...(a.notes && { notes: a.notes }),
    }));

    if (updateItems.length === 0 && addItems.length === 0) {
      onClose();
      return;
    }

    if (hasAcceptedReduction) {
      if (!/^\d{4}$/.test(pin.trim())) {
        setError('Valid 4-digit staff PIN is required to reduce quantity on an accepted order');
        return;
      }
      if (!reason.trim()) {
        setError('Please enter a reason for reducing item quantity');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave(target.order.id, {
        addItems,
        updateItems,
        ...(hasAcceptedReduction ? { pin: pin.trim(), reason: reason.trim() } : {}),
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save order edits');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(target)}
      onClose={onClose}
      title={`Edit Order #${target.order.id.slice(0, 6)} · ${target.tableLabel}`}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="max-h-[75vh] overflow-y-auto pr-1 space-y-4">
        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Existing Order Items (min qty 1; use PIN cancel to remove)
          </h4>
          {editedExisting.length === 0 ? (
            <p className="text-xs text-slate-400">No active editable items in this order.</p>
          ) : (
            <div className="space-y-2">
              {editedExisting.map((item) => (
                <div
                  key={item.orderItemId}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      <DietIndicator dietType={item.dietType} />
                      <span>{item.name}</span>
                      {item.variantName && (
                        <span className="text-slate-400 font-normal">({item.variantName})</span>
                      )}
                    </div>

                    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-2 py-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateExistingField(
                            item.orderItemId,
                            'quantity',
                            Math.max(1, item.quantity - 1)
                          )
                        }
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateExistingField(item.orderItemId, 'quantity', item.quantity + 1)
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) => updateExistingField(item.orderItemId, 'notes', e.target.value)}
                    placeholder="Kitchen / bar instructions..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Append new items */}
        {menu.length > 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 bg-slate-50/70 dark:bg-slate-800/30">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Append Additional Items
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={activeMenu?.id || ''}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                {menu.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.category})
                  </option>
                ))}
              </select>

              {activeMenu?.variants?.length > 0 ? (
                <select
                  value={selectedVariantId}
                  onChange={(e) => setSelectedVariantId(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  {activeMenu.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} — ₹{v.price}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center px-3 text-sm font-semibold">
                  ₹{Number(activeMenu?.basePrice || 0).toFixed(0)}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={addNotes}
                onChange={(e) => setAddNotes(e.target.value)}
                placeholder="Instructions (optional)"
                className="flex-1 min-w-[160px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
              />
              <div className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1">
                <button type="button" onClick={() => setAddQty((q) => Math.max(1, q - 1))}>
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-xs font-bold w-4 text-center">{addQty}</span>
                <button type="button" onClick={() => setAddQty((q) => q + 1)}>
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <Button type="button" size="sm" variant="secondary" onClick={handleAppendNew}>
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </div>

            {addedLines.length > 0 && (
              <div className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-700">
                {addedLines.map((line) => (
                  <div
                    key={line.tempId}
                    className="flex items-center justify-between text-xs bg-white dark:bg-slate-900 rounded-lg px-2.5 py-1.5"
                  >
                    <span>
                      + {line.quantity}x {line.name}
                      {line.variantName ? ` (${line.variantName})` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAddedLines((p) => p.filter((x) => x.tempId !== line.tempId))
                      }
                      className="text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {hasAcceptedReduction && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/30 p-3 space-y-2.5">
            <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
              Staff PIN &amp; Reason Required (Quantity Reduced on Accepted Order)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-digit PIN"
                className="rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-mono tracking-widest"
              />
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for reducing quantity..."
                className="sm:col-span-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            <Save className="h-4 w-4" /> Save Order Updates
          </Button>
        </div>
      </form>
    </Modal>
  );
}
