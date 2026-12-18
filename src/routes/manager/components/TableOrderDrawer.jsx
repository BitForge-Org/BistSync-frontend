import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Disc,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import CustomerPhoneTypeahead from '../../../components/ui/CustomerPhoneTypeahead';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import AvailabilityBadge from '../../../components/ui/AvailabilityBadge';
import DietIndicator from '../../../components/ui/DietIndicator';

export default function TableOrderDrawer({
  table,
  tables = [],
  menu = [],
  onSwitchTable,
  onPrintBill,
  onClose,
  onSubmit,
}) {
  const { cafe } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('ALL');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedWalletMins, setSelectedWalletMins] = useState(null);
  const [selectedVariantsByItem, setSelectedVariantsByItem] = useState({});
  const [showExistingOrders, setShowExistingOrders] = useState(true);

  const [expandedItemId, setExpandedItemId] = useState('');
  const [addonIds, setAddonIds] = useState([]);
  const [notes, setNotes] = useState('');

  const [cart, setCart] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    if (!table) return;
    setSearch('');
    setSelectedCat('ALL');
    setCustomerName('');
    setCustomerPhone('');
    setSelectedWalletMins(null);
    setSelectedVariantsByItem({});
    setShowExistingOrders(true);
    setExpandedItemId('');
    setAddonIds([]);
    setNotes('');
    setCart([]);
    setError('');
    setTimeout(() => searchRef.current?.focus(), 60);
  }, [table?.id]);

  const categoryCounts = useMemo(() => {
    const counts = new Map();
    for (const m of menu) {
      if (m.category) {
        counts.set(m.category, (counts.get(m.category) || 0) + 1);
      }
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
        const hay = `${m.name} ${m.category || ''} ${m.basePrice || ''} ${m.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menu, search, selectedCat]);

  if (!table) return null;

  const isOccupied = Boolean(table.openSession);
  const isPool = table.type === 'POOL';
  const activeWalletMins = isOccupied
    ? table.openSession?.primaryCustomer?.poolWalletMinutes
    : selectedWalletMins;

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

  const addLineToCart = ({
    item,
    chosenVariant = null,
    chosenAddons = [],
    lineNotes = '',
    quantityToAdd = 1,
  }) => {
    const defVar = chosenVariant || getActiveVariant(item);
    const unitPrice = defVar ? Number(defVar.price) : Number(item.basePrice || 0);
    const addonsTotal = chosenAddons.reduce((sum, a) => sum + Number(a.price || 0), 0);
    const cleanAddonIds = chosenAddons.map((a) => a.id).sort();
    const cleanNotes = lineNotes.trim();
    const key = `${item.id}|${defVar?.id || ''}|${cleanAddonIds.join(',')}|${cleanNotes}`;
    const addQty = Math.max(1, Number(quantityToAdd) || 1);

    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + addQty } : l));
      }
      return [
        ...prev,
        {
          key,
          menuItemId: item.id,
          name: item.name,
          dietType: item.dietType,
          requiresKitchen: item.requiresKitchen,
          taxPercentage: Number(item.taxPercentage || 0),
          menuVariantId: defVar?.id || null,
          variantName: defVar?.name || null,
          addonIds: cleanAddonIds,
          addonNames: chosenAddons.map((a) => a.name),
          unitTotal: unitPrice + addonsTotal,
          quantity: addQty,
          notes: cleanNotes,
        },
      ];
    });
  };

  const updateCartQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((line) => (line.key === key ? { ...line, quantity: line.quantity + delta } : line))
        .filter((line) => line.quantity > 0)
    );
  };

  const handleConfirmCustomized = (item) => {
    const chosenVariant = getActiveVariant(item);
    const chosenAddons = (item.addons || []).filter((a) => addonIds.includes(a.id));
    addLineToCart({
      item,
      chosenVariant,
      chosenAddons,
      lineNotes: notes,
    });
    setExpandedItemId('');
    setNotes('');
    setAddonIds([]);
  };

  const cartSubtotal = cart.reduce((sum, l) => sum + l.unitTotal * l.quantity, 0);
  const cartQty = cart.reduce((sum, l) => sum + l.quantity, 0);

  const gstEnabled = Boolean(cafe?.gstEnabled ?? table.openSession?.cafe?.gstEnabled);
  const taxInclusive = Boolean(cafe?.taxInclusive ?? table.openSession?.cafe?.taxInclusive);
  const cartTaxAmount = cart.reduce((sum, l) => {
    const pct = Number(l.taxPercentage ?? cafe?.gstPercentage ?? 0);
    if (!gstEnabled || pct <= 0) return sum;
    const lineTotal = l.unitTotal * l.quantity;
    if (taxInclusive) {
      return sum + (lineTotal - lineTotal / (1 + pct / 100));
    }
    return sum + lineTotal * (pct / 100);
  }, 0);

  const existingFoodTotal = Number(table.openSession?.runningFoodTotal || 0);
  const existingPoolTotal = Number(
    table.openSession?.runningPoolTotal ?? table.openSession?.poolTotal ?? 0
  );
  const existingGrandTotal = Number(
    table.openSession?.grandTotal ?? table.openSession?.runningTotal ?? existingFoodTotal
  );
  const estimatedPayable =
    existingGrandTotal + cartSubtotal + (gstEnabled && !taxInclusive ? cartTaxAmount : 0);

  const validOrders = (table.openSession?.orders || []).filter(
    (ord) =>
      ord.status !== 'CANCELLED' &&
      (ord.items || []).some((it) => it.kdsStatus !== 'CANCELLED')
  );
  const lastRoundOrder = validOrders.length > 0 ? validOrders[validOrders.length - 1] : null;

  const handleRepeatLastRound = () => {
    if (!lastRoundOrder) return;
    let addedCount = 0;
    let skippedCount = 0;

    for (const prevItem of lastRoundOrder.items || []) {
      if (prevItem.kdsStatus === 'CANCELLED') continue;
      const menuObj = menu.find((m) => m.id === prevItem.menuItemId);
      const allVarOut =
        menuObj?.variants?.length > 0 && menuObj.variants.every((v) => v.isAvailable === false);
      if (!menuObj || menuObj.isAvailable === false || allVarOut) {
        skippedCount += 1;
        continue;
      }
      const chosenVar = prevItem.menuVariantId
        ? menuObj.variants?.find((v) => v.id === prevItem.menuVariantId)
        : null;
      if (prevItem.menuVariantId && (!chosenVar || chosenVar.isAvailable === false)) {
        skippedCount += 1;
        continue;
      }
      const chosenAddonIds = (prevItem.addons || []).map(
        (a) => a.cafeAddonId || a.cafeAddon?.id
      );
      const chosenAddons = (menuObj.addons || []).filter(
        (a) => chosenAddonIds.includes(a.id) && a.isAvailable !== false
      );
      addLineToCart({
        item: menuObj,
        chosenVariant: chosenVar,
        chosenAddons,
        lineNotes: prevItem.notes || '',
        quantityToAdd: prevItem.quantity || 1,
      });
      addedCount += 1;
    }

    if (addedCount === 0 && skippedCount > 0) {
      setError('Items from the last round are currently out of stock.');
    } else if (skippedCount > 0) {
      setError(`${skippedCount} out-of-stock item(s) were skipped from the last round.`);
    } else {
      setError('');
    }
  };

  const existingItems = (table.openSession?.orders || []).flatMap((ord) =>
    (ord.items || [])
      .filter((it) => it.kdsStatus !== 'CANCELLED')
      .map((it) => ({ ...it, orderStatus: ord.status }))
  );

  const switchableTables = tables.filter((t) => !t.mergedIntoTableId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      setError('Add at least one item before sending to Kitchen KDS.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        tableId: table.id,
        ...(!isOccupied && customerName.trim() && { customerName: customerName.trim() }),
        ...(!isOccupied && customerPhone.trim() && { customerPhone: customerPhone.trim() }),
        items: cart.map((l) => ({
          menuItemId: l.menuItemId,
          ...(l.menuVariantId && { menuVariantId: l.menuVariantId }),
          addonIds: l.addonIds,
          quantity: l.quantity,
          ...(l.notes && { notes: l.notes }),
        })),
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to place direct table order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(table)}
      onClose={onClose}
      title={
        <div className="flex flex-wrap items-center gap-2">
          <span>Direct Table Order · {table.tableCode}</span>
          <Badge tone={isOccupied ? (isPool ? 'indigo' : 'coral') : 'teal'}>
            {isOccupied ? (isPool ? 'Pool Active' : 'Occupied') : 'Available'}
          </Badge>
        </div>
      }
      maxWidth="max-w-5xl w-[95vw]"
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Fast Table Switcher Bar */}
        {switchableTables.length > 1 && onSwitchTable && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
              Switch Table:
            </span>
            {switchableTables.map((t) => {
              const active = t.id === table.id;
              const occ = Boolean(t.openSession);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSwitchTable(t)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-bold transition border ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900'
                      : occ
                        ? 'border-orange-200 bg-orange-50/70 text-orange-700 hover:bg-orange-100 dark:border-orange-900/50 dark:bg-orange-950/30 dark:text-orange-300'
                        : 'border-teal-200 bg-teal-50/60 text-teal-700 hover:bg-teal-100 dark:border-teal-900/50 dark:bg-teal-950/20 dark:text-teal-300'
                  }`}
                >
                  {t.tableCode}
                </button>
              );
            })}
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-600 dark:text-red-300">
            {error}
          </div>
        )}

        {/* Split-Pane Layout: Left Menu (62%) / Right Bill & Cart (38%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:h-[72vh] lg:max-h-[680px] max-h-[78vh] overflow-y-auto lg:overflow-hidden pr-0.5 lg:pr-0">
          {/* LEFT PANE: Fast Text-First Menu Finder */}
          <div className="lg:col-span-7 flex flex-col min-h-0 space-y-2.5 pr-0 lg:pr-2 lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dish, category, or ₹ price..."
                className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F4F6F9] dark:bg-slate-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand focus:bg-white dark:focus:bg-slate-900"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 shrink-0">
              {categoryCounts.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCat(cat.name)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition border ${
                    selectedCat === cat.name
                      ? 'bg-brand text-white border-brand shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {cat.name === 'ALL' ? 'All' : cat.name} ({cat.count})
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 max-h-[42vh] lg:max-h-none overflow-y-auto space-y-1.5 pr-1">
              {visibleMenu.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center text-xs text-slate-500">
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
                  const simpleCartLine = cart.find((l) => l.key === simpleKey);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-2.5 space-y-2 transition ${
                        isAvailable
                          ? 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                          : 'border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/15 opacity-65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <DietIndicator dietType={item.dietType} />
                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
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
                            <span>· {item.category}</span>
                            {item.variants?.length > 1 && (
                              <div className="flex flex-wrap items-center gap-1 ml-1">
                                {item.variants.map((v) => {
                                  const picked = activeVar?.id === v.id;
                                  return (
                                    <button
                                      key={v.id}
                                      type="button"
                                      disabled={!isAvailable || v.isAvailable === false}
                                      onClick={() =>
                                        setSelectedVariantsByItem((prev) => ({
                                          ...prev,
                                          [item.id]: v.id,
                                        }))
                                      }
                                      className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition ${
                                        picked
                                          ? 'border-brand bg-brand/10 text-brand'
                                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                      }`}
                                    >
                                      {v.name} ₹{Number(v.price).toFixed(0)}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {(item.addons?.length > 0 || isExpanded) && (
                            <button
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => {
                                if (isExpanded) {
                                  setExpandedItemId('');
                                } else {
                                  setExpandedItemId(item.id);
                                  setAddonIds([]);
                                  setNotes('');
                                }
                              }}
                              title="Add-ons & kitchen note"
                              className={`p-1.5 rounded-lg border text-xs transition ${
                                isExpanded
                                  ? 'border-brand bg-brand/10 text-brand'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-brand'
                              }`}
                            >
                              <SlidersHorizontal className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {simpleCartLine ? (
                            <div className="inline-flex items-center gap-1 rounded-xl border border-teal-500/40 bg-teal-50 dark:bg-teal-950/30 px-1 py-0.5">
                              <button
                                type="button"
                                onClick={() => updateCartQty(simpleCartLine.key, -1)}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-5 text-center text-xs font-extrabold text-teal-800 dark:text-teal-200">
                                {simpleCartLine.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={!isAvailable}
                                onClick={() => updateCartQty(simpleCartLine.key, 1)}
                                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-teal-700 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/50"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              disabled={!isAvailable}
                              onClick={() => addLineToCart({ item, chosenVariant: activeVar })}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Add
                            </Button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2 bg-[#F4F6F9] dark:bg-slate-800/50 p-2.5 rounded-xl">
                          {item.addons?.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {item.addons.map((a) => {
                                const selected = addonIds.includes(a.id);
                                return (
                                  <button
                                    key={a.id}
                                    type="button"
                                    onClick={() =>
                                      setAddonIds((prev) =>
                                        prev.includes(a.id)
                                          ? prev.filter((id) => id !== a.id)
                                          : [...prev, a.id]
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-full border text-[11px] font-medium ${
                                      selected
                                        ? 'border-brand bg-brand text-white'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                                    }`}
                                  >
                                    + {a.name} (₹{a.price})
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={notes}
                              onChange={(e) => setNotes(e.target.value)}
                              placeholder="Kitchen note (e.g. less spicy, extra ice)..."
                              className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs"
                            />
                            <Button type="button" size="sm" onClick={() => handleConfirmCustomized(item)}>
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

          {/* RIGHT PANE: Guest Details + Running Table Bill + New Cart */}
          <div className="lg:col-span-5 flex flex-col min-h-0 space-y-2.5">
            {isOccupied ? (
              <div className="rounded-xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50 px-3 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white truncate">
                    {table.openSession?.primaryCustomer?.name || 'Guest'}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {table.openSession?.primaryCustomer?.phone || 'Walk-in'}
                    {isPool && ` · Pool ₹${table.hourlyRate}/hr`}
                  </div>
                </div>
                {typeof activeWalletMins === 'number' && (
                  <Badge tone="indigo">
                    <Wallet className="w-3 h-3 mr-1" /> {activeWalletMins}m Wallet
                  </Badge>
                )}
              </div>
            ) : (
              <div className="space-y-2 bg-[#F4F6F9] dark:bg-slate-800/50 p-2.5 rounded-xl border border-[#E5E7EB] dark:border-slate-700 shrink-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <CustomerPhoneTypeahead
                    label="Guest Phone"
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
                    placeholder="0000000000"
                  />
                  <Input
                    label="Guest Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walk-in Guest"
                  />
                </div>
                {typeof activeWalletMins === 'number' && (
                  <div className="flex items-center justify-end">
                    <Badge tone="indigo">
                      <Wallet className="w-3 h-3 mr-1" /> Wallet: {activeWalletMins} mins
                    </Badge>
                  </div>
                )}
              </div>
            )}

            {/* Collapsible Existing Ordered Items */}
            {isOccupied && existingItems.length > 0 && (
              <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setShowExistingOrders((prev) => !prev)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/70 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <span>Already Ordered on Table ({existingItems.length})</span>
                  {showExistingOrders ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {showExistingOrders && (
                  <div className="max-h-32 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 px-3 py-1 text-[11px]">
                    {existingItems.map((it) => (
                      <div key={it.id} className="py-1.5 flex items-center justify-between gap-2">
                        <span className="truncate font-medium">
                          {it.quantity}x {it.menuItem?.name}
                          {it.menuVariant?.name ? ` (${it.menuVariant.name})` : ''}
                        </span>
                        <Badge
                          tone={
                            it.kdsStatus === 'SERVED' || it.kdsStatus === 'READY'
                              ? 'teal'
                              : it.kdsStatus === 'PREPARING'
                                ? 'coral'
                                : 'neutral'
                          }
                        >
                          {it.orderStatus === 'PENDING_WAITER' ? 'PENDING' : it.kdsStatus}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* New Cart Batch */}
            <div className="flex-1 min-h-0 flex flex-col rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs font-bold">
                <span className="flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-brand" />
                  New Order Batch ({cartQty})
                </span>
                <div className="flex items-center gap-2">
                  {lastRoundOrder && (
                    <button
                      type="button"
                      onClick={handleRepeatLastRound}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-950/40 dark:text-teal-300 text-[11px] font-bold transition"
                      title="Re-add items from this table's latest round"
                    >
                      <RotateCcw className="w-3 h-3" /> Repeat Last Round
                    </button>
                  )}
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-[11px] font-semibold text-red-500 hover:underline"
                    >
                      Clear Cart
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2">
                {cart.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-center text-xs text-slate-400 p-4">
                    Select dishes on the left to build a new order batch for {table.tableCode}.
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
                        {line.notes && (
                          <div className="text-[10px] text-orange-600 truncate">
                            Note: {line.notes}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateCartQty(line.key, -1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-5 text-center font-bold">{line.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(line.key, 1)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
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

            {/* Live Bill & Payment Summary */}
            <div className="rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-[#F4F6F9] dark:bg-slate-800/70 p-3 space-y-1.5 text-xs shrink-0">
              {isOccupied && (
                <>
                  <div className="flex justify-between text-slate-500">
                    <span>Existing Table Bill (incl. tax)</span>
                    <span>₹{existingGrandTotal.toFixed(2)}</span>
                  </div>
                  {existingPoolTotal > 0 && (
                    <div className="flex justify-between text-indigo-600 dark:text-indigo-400">
                      <span className="inline-flex items-center gap-1">
                        <Disc className="w-3 h-3" /> Pool Charges
                      </span>
                      <span>₹{existingPoolTotal.toFixed(2)}</span>
                    </div>
                  )}
                </>
              )}
              <div className="flex justify-between text-slate-700 dark:text-slate-300 font-medium">
                <span>New Cart Items ({cartQty})</span>
                <span>₹{cartSubtotal.toFixed(2)}</span>
              </div>
              {gstEnabled && cartTaxAmount > 0 && (
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Est. Cart GST ({taxInclusive ? 'Incl.' : 'Excl.'})</span>
                  <span>
                    {taxInclusive ? '' : '+'}₹{cartTaxAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center pt-1.5 border-t border-slate-200 dark:border-slate-700 text-sm font-extrabold">
                <span>Estimated Payable</span>
                <span className="text-teal-600 dark:text-teal-400">
                  ₹{estimatedPayable.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isOccupied && onPrintBill && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onPrintBill(table.openSession.id)}
                >
                  <Printer className="w-4 h-4 mr-1" /> Print Bill
                </Button>
              )}
              <Button
                type="submit"
                className="flex-1"
                loading={submitting}
                disabled={cart.length === 0}
              >
                Send to KDS ({cartQty} · ₹{cartSubtotal.toFixed(0)})
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
