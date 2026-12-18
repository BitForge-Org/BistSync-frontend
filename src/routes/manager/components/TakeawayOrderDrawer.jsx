import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, Search, ShoppingBag, SlidersHorizontal, Trash2, Wallet, X, Zap } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import CustomerPhoneTypeahead from '../../../components/ui/CustomerPhoneTypeahead';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import AvailabilityBadge from '../../../components/ui/AvailabilityBadge';
import DietIndicator from '../../../components/ui/DietIndicator';

export default function TakeawayOrderDrawer({ open, menu = [], onClose, onSubmit }) {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedWalletMins, setSelectedWalletMins] = useState(null);

  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [selectedVariantsByItem, setSelectedVariantsByItem] = useState({});
  const [expandedItemId, setExpandedItemId] = useState('');
  const [addonIds, setAddonIds] = useState([]);
  const [notes, setNotes] = useState('');

  const [cart, setCart] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setCustomerName('');
    setCustomerPhone('');
    setSelectedWalletMins(null);
    setSearch('');
    setSelectedCat('ALL');
    setSelectedVariantsByItem({});
    setExpandedItemId('');
    setAddonIds([]);
    setNotes('');
    setCart([]);
    setError('');
    setTimeout(() => searchRef.current?.focus(), 60);
  }, [open]);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    for (const m of menu) {
      if (m.category) counts.set(m.category, (counts.get(m.category) || 0) + 1);
    }
    return [
      { name: 'ALL', count: menu.length },
      ...Array.from(counts.entries()).map(([name, count]) => ({ name, count })),
    ];
  }, [menu]);

  const visibleMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((m) => {
      if (selectedCat !== 'ALL' && m.category !== selectedCat) return false;
      if (q) {
        const hay = `${m.name} ${m.category || ''} ${m.basePrice || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menu, search, selectedCat]);

  if (!open) return null;

  const getActiveVariant = (item) => {
    const chosenId = selectedVariantsByItem[item.id];
    if (chosenId) {
      const found = item.variants?.find((v) => v.id === chosenId);
      if (found) return found;
    }
    return (
      item.variants?.find((v) => v.isDefault && v.isAvailable !== false) ||
      item.variants?.find((v) => v.isAvailable !== false) ||
      item.variants?.find((v) => v.isDefault) ||
      item.variants?.[0] ||
      null
    );
  };

  const addLine = ({ item, chosenVariant = null, chosenAddons = [], lineNotes = '' }) => {
    const activeVariant = chosenVariant || getActiveVariant(item);
    const unitPrice = activeVariant ? Number(activeVariant.price) : Number(item.basePrice || 0);
    const addonsTotal = chosenAddons.reduce((sum, a) => sum + Number(a.price || 0), 0);
    const cleanAddonIds = chosenAddons.map((a) => a.id).sort();
    const cleanNotes = lineNotes.trim();
    const key = `${item.id}|${activeVariant?.id || ''}|${cleanAddonIds.join(',')}|${cleanNotes}`;

    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l));
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          dietType: item.dietType,
          menuVariantId: activeVariant?.id || null,
          variantName: activeVariant?.name || null,
          addonIds: cleanAddonIds,
          addonNames: chosenAddons.map((a) => a.name),
          unitTotal: unitPrice + addonsTotal,
          quantity: 1,
          notes: cleanNotes,
        },
      ];
    });
  };

  const updateCartQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, quantity: l.quantity + delta } : l))
        .filter((l) => l.quantity > 0)
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      setError('Add at least one item to the takeaway order.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: cart.map((l) => ({
          menuItemId: l.menuItemId,
          ...(l.menuVariantId && { menuVariantId: l.menuVariantId }),
          quantity: l.quantity,
          addonIds: l.addonIds,
          ...(l.notes && { notes: l.notes }),
        })),
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create takeaway order');
    } finally {
      setSubmitting(false);
    }
  };

  const subtotal = cart.reduce((s, l) => s + l.unitTotal * l.quantity, 0);
  const totalQty = cart.reduce((s, l) => s + l.quantity, 0);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Walk-in Takeaway Order (TW)"
      maxWidth="max-w-4xl w-[95vw]"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[70vh] lg:max-h-[640px] max-h-[78vh] overflow-y-auto lg:overflow-hidden pr-0.5 lg:pr-0">
          {/* LEFT PANE: Image-Free Fast Menu Picker */}
          <div className="lg:col-span-7 flex flex-col min-h-0 space-y-2.5 lg:pr-2 lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search takeaway dishes or drinks..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F6F9] dark:bg-slate-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand focus:bg-white dark:focus:bg-slate-900"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 shrink-0">
              {categoryCounts.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedCat(c.name)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition border ${
                    selectedCat === c.name
                      ? 'bg-brand text-white border-brand'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {c.name === 'ALL' ? 'All' : c.name} ({c.count})
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 max-h-[42vh] lg:max-h-none overflow-y-auto space-y-1.5 pr-1">
              {visibleMenu.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No menu items match your search.
                </div>
              ) : (
                visibleMenu.map((item) => {
                  const allVariantsOut =
                    Array.isArray(item.variants) &&
                    item.variants.length > 0 &&
                    item.variants.every((v) => v.isAvailable === false);
                  const isAvailable = item.isAvailable !== false && !allVariantsOut;
                  const activeVar = getActiveVariant(item);
                  const price = activeVar ? Number(activeVar.price) : Number(item.basePrice || 0);
                  const isExpanded = expandedItemId === item.id;
                  const simpleKey = `${item.id}|${activeVar?.id || ''}|${''}|${''}`;
                  const simpleLine = cart.find((l) => l.key === simpleKey);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-2.5 space-y-2 ${
                        isAvailable
                          ? 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900'
                          : 'border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/15 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <DietIndicator dietType={item.dietType} />
                            <span className="font-bold text-xs sm:text-sm truncate">
                              {item.name}
                            </span>
                            {item.requiresKitchen === false && (
                              <Badge tone="teal">
                                <Zap className="w-2.5 h-2.5 mr-0.5" /> Direct
                              </Badge>
                            )}
                            <AvailabilityBadge isAvailable={isAvailable} />
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span className="font-extrabold text-slate-900 dark:text-slate-100">
                              ₹{price.toFixed(0)}
                            </span>
                            {item.variants?.length > 1 &&
                              item.variants.map((v) => (
                                <button
                                  key={v.id}
                                  type="button"
                                  disabled={!isAvailable || v.isAvailable === false}
                                  onClick={() =>
                                    setSelectedVariantsByItem((p) => ({ ...p, [item.id]: v.id }))
                                  }
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold disabled:opacity-40 ${
                                    activeVar?.id === v.id
                                      ? 'border-brand bg-brand/10 text-brand'
                                      : 'border-slate-200 dark:border-slate-700'
                                  }`}
                                >
                                  {v.name} ₹{Number(v.price).toFixed(0)}
                                </button>
                              ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.addons?.length > 0 && (
                            <button
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => {
                                setExpandedItemId(isExpanded ? '' : item.id);
                                setAddonIds([]);
                                setNotes('');
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500"
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {simpleLine ? (
                            <div className="inline-flex items-center gap-1 rounded-xl border border-teal-500/40 bg-teal-50 px-1 py-0.5">
                              <button
                                type="button"
                                onClick={() => updateCartQty(simpleLine.key, -1)}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-teal-700 hover:bg-teal-100"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-5 text-center text-xs font-extrabold text-teal-800">
                                {simpleLine.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={!isAvailable}
                                onClick={() => updateCartQty(simpleLine.key, 1)}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-teal-700 hover:bg-teal-100"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={!isAvailable}
                              onClick={() => addLine({ item, chosenVariant: activeVar })}
                            >
                              <Plus className="w-3.5 h-3.5" /> Add
                            </Button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 bg-[#F4F6F9] dark:bg-slate-800/40 p-2 rounded-xl">
                          <div className="flex flex-wrap gap-1.5">
                            {(item.addons || []).map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() =>
                                  setAddonIds((p) =>
                                    p.includes(a.id) ? p.filter((x) => x !== a.id) : [...p, a.id]
                                  )
                                }
                                className={`px-2 py-0.5 rounded-full border text-[11px] ${
                                  addonIds.includes(a.id)
                                    ? 'border-brand bg-brand text-white'
                                    : 'border-slate-200 bg-white dark:bg-slate-900'
                                }`}
                              >
                                + {a.name} (₹{a.price})
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              placeholder="Packing note..."
                              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                addLine({
                                  item,
                                  chosenVariant: activeVar,
                                  chosenAddons: (item.addons || []).filter((a) =>
                                    addonIds.includes(a.id)
                                  ),
                                  lineNotes: notes,
                                });
                                setExpandedItemId('');
                                setAddonIds([]);
                                setNotes('');
                              }}
                            >
                              Add Selected
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT PANE: Customer + Takeaway Cart */}
          <div className="lg:col-span-5 flex flex-col min-h-0 space-y-2.5">
            <div className="space-y-2 bg-[#F4F6F9] dark:bg-slate-800/50 p-3 rounded-xl border border-[#E5E7EB] dark:border-slate-700 shrink-0">
              <CustomerPhoneTypeahead
                label="Phone Number *"
                required
                phoneValue={customerPhone}
                onPhoneChange={(val) => {
                  setCustomerPhone(val);
                  setSelectedWalletMins(null);
                }}
                onSelectCustomer={(cust) => {
                  setCustomerName(cust.name || '');
                  setSelectedWalletMins(
                    typeof cust.poolWalletMinutes === 'number' ? cust.poolWalletMinutes : null
                  );
                }}
                placeholder="Type mobile number & press Enter..."
              />
              <Input
                label="Customer Name *"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Ananya"
              />
              {typeof selectedWalletMins === 'number' && (
                <div className="flex items-center justify-between pt-1 text-xs">
                  <span className="text-slate-500">Customer Wallet</span>
                  <Badge tone="indigo">
                    <Wallet className="w-3 h-3 mr-1" /> {selectedWalletMins} mins
                  </Badge>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 text-xs font-bold flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-brand" />
                Takeaway Cart ({totalQty})
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
                {cart.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    Add items from the menu to create a takeaway ticket.
                  </div>
                ) : (
                  cart.map((line) => (
                    <div
                      key={line.key}
                      className="rounded-lg bg-[#F4F6F9] dark:bg-slate-800/60 p-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold truncate">
                          {line.name}
                          {line.variantName ? ` (${line.variantName})` : ''}
                        </div>
                        {line.addonNames.length > 0 && (
                          <div className="text-[10px] text-slate-500 truncate">
                            + {line.addonNames.join(', ')}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(line.key, -1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border bg-white dark:bg-slate-900"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center font-bold">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(line.key, 1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border bg-white dark:bg-slate-900"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-12 text-right font-bold">
                          ₹{(line.unitTotal * line.quantity).toFixed(0)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCart((p) => p.filter((x) => x.key !== line.key))}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800 shrink-0">
              <div className="text-sm font-extrabold text-teal-600 dark:text-teal-400">
                Total: ₹{subtotal.toFixed(0)}
              </div>
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" loading={submitting} disabled={cart.length === 0}>
                  Send Takeaway
                </Button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
