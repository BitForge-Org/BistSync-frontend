import { useEffect, useState } from 'react';
import { Minus, Plus, Zap } from 'lucide-react';
import Modal from '../../../../components/ui/Modal';
import Button from '../../../../components/ui/Button';
import DietIndicator from '../../../../components/ui/DietIndicator';
import Badge from '../../../../components/ui/Badge';

export default function ItemCustomizeSheet({ item, onClose, onAddToCart }) {
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!item) return;
    const defaultVariant =
      item.variants?.find((v) => v.isDefault) || item.variants?.[0] || null;
    setSelectedVariantId(defaultVariant?.id || null);
    setSelectedAddonIds([]);
    setQuantity(1);
    setNotes('');
  }, [item]);

  if (!item) return null;

  const activeVariant = item.variants?.find((v) => v.id === selectedVariantId);
  const unitBase = activeVariant ? activeVariant.price : item.basePrice;
  const addonsTotal = (item.addons || [])
    .filter((a) => selectedAddonIds.includes(a.id))
    .reduce((sum, a) => sum + a.price, 0);
  const lineTotal = (unitBase + addonsTotal) * quantity;

  const toggleAddon = (addonId) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleConfirm = () => {
    onAddToCart({
      menuItemId: item.id,
      name: item.name,
      dietType: item.dietType,
      requiresKitchen: item.requiresKitchen,
      menuVariantId: activeVariant?.id || null,
      variantName: activeVariant?.name || null,
      addonIds: [...selectedAddonIds].sort(),
      addonNames: (item.addons || [])
        .filter((a) => selectedAddonIds.includes(a.id))
        .map((a) => a.name),
      unitTotal: unitBase + addonsTotal,
      quantity,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <Modal open={Boolean(item)} onClose={onClose} title={item.name}>
      <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <DietIndicator dietType={item.dietType} />
          <span>{item.category}</span>
          {item.requiresKitchen === false && (
            <Badge tone="success">
              <Zap className="h-3 w-3 mr-0.5" />
              Direct Serve
            </Badge>
          )}
        </div>

        {item.description && (
          <p className="text-xs text-slate-600 dark:text-slate-300">{item.description}</p>
        )}

        {item.variants?.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Choose Size / Variant
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {item.variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVariantId(v.id)}
                  className={`p-2.5 rounded-xl border text-left text-xs transition ${
                    selectedVariantId === v.id
                      ? 'border-brand bg-brand/10 font-semibold'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div>{v.name}</div>
                  <div className="text-slate-500 mt-0.5">₹{v.price}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {item.addons?.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Add-ons
            </h4>
            <div className="space-y-1.5">
              {item.addons.map((addon) => {
                const checked = selectedAddonIds.includes(addon.id);
                return (
                  <label
                    key={addon.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer ${
                      checked
                        ? 'border-brand bg-brand/10'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddon(addon.id)}
                        className="rounded accent-brand"
                      />
                      <span>{addon.name}</span>
                    </div>
                    <span className="font-medium">+₹{addon.price}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
            Kitchen / Bar Note (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Less ice, extra spicy..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="inline-flex items-center gap-3 rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-1 text-slate-600 dark:text-slate-300"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-bold min-w-[1.25rem] text-center">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="p-1 text-slate-600 dark:text-slate-300"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <Button onClick={handleConfirm} className="px-5 py-2.5 text-sm">
            Add to Order · ₹{lineTotal.toFixed(0)}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
