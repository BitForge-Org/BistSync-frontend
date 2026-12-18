import { useMemo, useState } from 'react';
import { Edit2, Flame, FlaskConical, Plus, Trash2, Zap } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import DietIndicator from '../../../components/ui/DietIndicator';
import AvailabilityBadge from '../../../components/ui/AvailabilityBadge';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';
import CategoryTypeahead from '../../../components/ui/CategoryTypeahead';
import MenuRecipeModal from './MenuRecipeModal';

const EMPTY_MENU = {
  name: '',
  description: '',
  category: '',
  imageUrl: '',
  basePrice: '',
  dietType: 'VEG',
  requiresKitchen: true,
  taxPercentage: '5',
  isAvailable: true,
  variants: [{ name: 'Regular', price: '', isDefault: true }],
  addonIds: [],
};

export default function MenuManager({ menuItems, addons, onReload }) {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('ALL');
  const [dietFilter, setDietFilter] = useState('ALL');
  const [routingFilter, setRoutingFilter] = useState('ALL');
  const [availFilter, setAvailFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_MENU);
  const [saving, setSaving] = useState(false);
  const [togglingKey, setTogglingKey] = useState('');
  const [recipeTarget, setRecipeTarget] = useState(null);
  const [error, setError] = useState('');

  const categoryNames = useMemo(
    () => Array.from(new Set(menuItems.map((m) => m.category).filter(Boolean))).sort(),
    [menuItems]
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (filterCat !== 'ALL' && m.category !== filterCat) return false;
      if (dietFilter !== 'ALL' && m.dietType !== dietFilter) return false;
      if (routingFilter === 'KITCHEN' && m.requiresKitchen === false) return false;
      if (routingFilter === 'DIRECT' && m.requiresKitchen !== false) return false;
      if (availFilter === 'AVAILABLE' && !m.isAvailable) return false;
      if (availFilter === 'UNAVAILABLE' && m.isAvailable) return false;
      if (q) {
        const hay = `${m.name} ${m.category || ''} ${m.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, search, filterCat, dietFilter, routingFilter, availFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_MENU);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      name: item.name,
      description: item.description || '',
      category: item.category,
      imageUrl: item.imageUrl || '',
      basePrice: String(item.basePrice ?? ''),
      dietType: item.dietType || 'VEG',
      requiresKitchen: item.requiresKitchen !== false,
      taxPercentage: String(item.taxPercentage ?? 0),
      isAvailable: Boolean(item.isAvailable),
      variants:
        item.variants?.length > 0
          ? item.variants.map((v) => ({
              id: v.id,
              name: v.name,
              price: String(v.price),
              isDefault: Boolean(v.isDefault),
              isAvailable: v.isAvailable !== false,
            }))
          : [],
      addonIds: (item.addons || []).map((a) => a.id),
    });
    setError('');
    setModalOpen(true);
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        { name: '', price: '', isDefault: prev.variants.length === 0 },
      ],
    }));
  };

  const removeVariantRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== idx),
    }));
  };

  const updateVariant = (idx, key, value) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => {
        if (key === 'isDefault' && value) {
          return { ...v, isDefault: i === idx };
        }
        return i === idx ? { ...v, [key]: value } : v;
      }),
    }));
  };

  const toggleAddonLink = (addonId) => {
    setForm((prev) => {
      const exists = prev.addonIds.includes(addonId);
      return {
        ...prev,
        addonIds: exists
          ? prev.addonIds.filter((id) => id !== addonId)
          : [...prev.addonIds, addonId],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const cleanVariants = form.variants
        .filter((v) => v.name.trim() && v.price !== '')
        .map((v, idx) => ({
          ...(v.id && { id: v.id }),
          name: v.name.trim(),
          price: Number(v.price),
          isDefault: Boolean(v.isDefault) || (idx === 0 && !form.variants.some((x) => x.isDefault)),
        }));

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category.trim(),
        imageUrl: form.imageUrl.trim() || null,
        ...(form.basePrice !== '' && { basePrice: Number(form.basePrice) }),
        dietType: form.dietType,
        requiresKitchen: form.requiresKitchen,
        taxPercentage: Number(form.taxPercentage || 0),
        isAvailable: form.isAvailable,
        variants: cleanVariants,
        addonIds: form.addonIds,
      };

      if (editing) {
        await adminApi.updateMenu(editing.id, payload);
      } else {
        await adminApi.createMenu(payload);
      }
      await onReload();
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save menu item');
    } finally {
      setSaving(false);
    }
  };

  const [actionError, setActionError] = useState('');

  const handleToggleItem = async (item) => {
    setTogglingKey(`item:${item.id}`);
    setActionError('');
    try {
      await adminApi.toggleMenu(item.id, !item.isAvailable);
      await onReload();
    } catch (err) {
      setActionError(err.response?.data?.error || err.response?.data?.message || 'Failed to update menu item status');
    } finally {
      setTogglingKey('');
    }
  };

  const handleToggleVariant = async (variant) => {
    setTogglingKey(`var:${variant.id}`);
    setActionError('');
    try {
      await adminApi.toggleVariant(variant.id, !variant.isAvailable);
      await onReload();
    } catch (err) {
      setActionError(err.response?.data?.error || err.response?.data?.message || 'Failed to update variant status');
    } finally {
      setTogglingKey('');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Menu &amp; Variants ({menuItems.length})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Configure dish pricing, per-item GST %, direct-serve vs KDS routing, and shared add-ons.
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Menu Item
        </Button>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError('')} className="text-xs font-bold underline shrink-0">Dismiss</button>
        </div>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search dishes, categories, or descriptions..."
        filters={[
          {
            label: 'Category',
            value: filterCat,
            onChange: setFilterCat,
            options: [
              { label: 'All Categories', value: 'ALL' },
              ...categoryNames.map((cat) => ({ label: cat, value: cat })),
            ],
          },
          {
            label: 'Diet',
            value: dietFilter,
            onChange: setDietFilter,
            options: [
              { label: 'All Diets', value: 'ALL' },
              { label: 'Veg Only', value: 'VEG' },
              { label: 'Non-Veg Only', value: 'NON_VEG' },
            ],
          },
          {
            label: 'Routing',
            value: routingFilter,
            onChange: setRoutingFilter,
            options: [
              { label: 'All Routing', value: 'ALL' },
              { label: 'Kitchen KDS', value: 'KITCHEN' },
              { label: 'Direct-Serve', value: 'DIRECT' },
            ],
          },
          {
            label: 'Stock',
            value: availFilter,
            onChange: setAvailFilter,
            options: [
              { label: 'All Stock', value: 'ALL' },
              { label: 'Available Only', value: 'AVAILABLE' },
              { label: 'Out of Stock', value: 'UNAVAILABLE' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setFilterCat('ALL');
          setDietFilter('ALL');
          setRoutingFilter('ALL');
          setAvailFilter('ALL');
        }}
      />

      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
          {menuItems.length === 0
            ? 'No menu items yet. Click "Add Menu Item" to create your first dish or drink.'
            : 'No menu items match your search/filter criteria.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {visibleItems.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 space-y-2.5 shadow-sm transition ${
                  item.isAvailable
                    ? 'border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    : 'border-rose-200 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/15 opacity-65'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <DietIndicator dietType={item.dietType} />
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                        {item.name}
                      </h3>
                      <AvailabilityBadge isAvailable={Boolean(item.isAvailable)} />
                    </div>
                    {item.description && (
                      <p className="text-[11px] text-slate-500 truncate">{item.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                        ₹{Number(item.basePrice).toFixed(0)}
                      </span>
                      <Badge tone="neutral">{item.category}</Badge>
                      <span>· {Number(item.taxPercentage || 0)}% GST</span>
                      {item.requiresKitchen ? (
                        <Badge tone="coral">
                          <Flame className="h-2.5 w-2.5 mr-0.5" /> KDS
                        </Badge>
                      ) : (
                        <Badge tone="teal">
                          <Zap className="h-2.5 w-2.5 mr-0.5" /> Direct
                        </Badge>
                      )}
                      {item.maxServingsPossible !== null && item.maxServingsPossible !== undefined ? (
                        <Badge
                          tone={
                            item.maxServingsPossible <= 0
                              ? 'danger'
                              : item.maxServingsPossible <= 5
                              ? 'warning'
                              : 'teal'
                          }
                        >
                          {item.maxServingsPossible} left
                        </Badge>
                      ) : (
                        <Badge tone="neutral">No Recipe</Badge>
                      )}
                      {item.ingredientCount > 0 && item.marginPercent !== null && item.marginPercent !== undefined && (
                        <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400">
                          · {Number(item.marginPercent).toFixed(0)}% margin
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <ToggleSwitch
                      checked={item.isAvailable}
                      disabled={togglingKey === `item:${item.id}`}
                      onChange={() => handleToggleItem(item)}
                    />
                    <button
                      type="button"
                      onClick={() => setRecipeTarget(item)}
                      className={`rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800 ${
                        item.ingredientCount > 0 ? 'text-brand' : 'text-slate-500'
                      }`}
                      title="Recipe & raw material mapping"
                    >
                      <FlaskConical className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Edit item"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {item.variants?.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5 flex flex-wrap gap-1.5">
                    {item.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        disabled={togglingKey === `var:${v.id}`}
                        onClick={() => handleToggleVariant(v)}
                        title="Click to toggle variant stock"
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] transition ${
                          v.isAvailable
                            ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70'
                            : 'border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/30 line-through opacity-70'
                        }`}
                      >
                        <span>{v.name}</span>
                        <span className="font-semibold">₹{Number(v.price)}</span>
                      </button>
                    ))}
                  </div>
                )}

                {item.addons?.length > 0 && (
                  <div className="flex items-center gap-1 overflow-x-auto text-[10px] text-slate-500 pb-0.5">
                    <span className="font-medium shrink-0">Add-ons:</span>
                    {item.addons.map((a) => (
                      <span
                        key={a.id}
                        className={`whitespace-nowrap rounded px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 ${
                          !a.isAvailable ? 'line-through opacity-60' : ''
                        }`}
                      >
                        {a.name} (+₹{a.price})
                      </span>
                    ))}
                  </div>
                )}
              </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Menu Item: ${editing.name}` : 'Create Menu Item'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="max-h-[75vh] overflow-y-auto pr-1 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Dish / Drink Name *"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Hazelnut Cold Coffee"
            />
            <CategoryTypeahead
              label="Category *"
              value={form.category}
              onChange={(val) => setForm((p) => ({ ...p, category: val }))}
              categories={categoryNames}
              placeholder="Select or type category (e.g. Beverages)"
            />
            <Input
              label="Base Price (₹)"
              type="number"
              min="0"
              step="0.01"
              value={form.basePrice}
              onChange={(e) => setForm((p) => ({ ...p, basePrice: e.target.value }))}
              placeholder="150 (or inferred from default variant)"
            />
            <Input
              label="Item GST (%)"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.taxPercentage}
              onChange={(e) => setForm((p) => ({ ...p, taxPercentage: e.target.value }))}
              placeholder="5"
            />
          </div>

          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Double espresso blended with chilled milk & roasted hazelnut"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Diet Type
              </label>
              <select
                value={form.dietType}
                onChange={(e) => setForm((p) => ({ ...p, dietType: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="VEG">Veg</option>
                <option value="NON_VEG">Non-Veg</option>
              </select>
            </div>

            <div className="flex flex-col justify-center space-y-1">
              <ToggleSwitch
                checked={form.requiresKitchen}
                onChange={(val) => setForm((p) => ({ ...p, requiresKitchen: val }))}
                label="Send to Kitchen KDS"
              />
              <p className="text-[11px] text-slate-500">
                {form.requiresKitchen
                  ? 'Routes to Kitchen display queue when accepted.'
                  : 'Direct-serve item (skips KDS and alerts waiter immediately as READY).'}
              </p>
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Size / Portion Variants
              </label>
              <Button type="button" variant="secondary" size="sm" onClick={addVariantRow}>
                <Plus className="h-3.5 w-3.5" /> Add Variant
              </Button>
            </div>

            {form.variants.map((v, idx) => (
              <div key={v.id || idx} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Variant (e.g. Regular)"
                  value={v.name}
                  onChange={(e) => updateVariant(idx, 'name', e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                />
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Price"
                  value={v.price}
                  onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                  className="w-28 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm"
                />
                <label className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                  <input
                    type="radio"
                    name="defaultVariant"
                    checked={Boolean(v.isDefault)}
                    onChange={() => updateVariant(idx, 'isDefault', true)}
                  />
                  Default
                </label>
                <button
                  type="button"
                  onClick={() => removeVariantRow(idx)}
                  className="rounded-lg p-1.5 text-slate-400 hover:text-red-500"
                  title="Remove variant"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Shared Cafe Add-ons */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Link Shared Cafe Add-ons
            </label>
            {addons.length === 0 ? (
              <p className="text-xs text-slate-500">
                No shared add-ons created yet. Create them in the Shared Add-ons tab first.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 p-2.5">
                {addons.map((addon) => {
                  const checked = form.addonIds.includes(addon.id);
                  return (
                    <label
                      key={addon.id}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs cursor-pointer transition ${
                        checked
                          ? 'border-brand bg-brand/10 text-slate-900 dark:text-slate-100'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAddonLink(addon.id)}
                      />
                      <span className="truncate">{addon.name}</span>
                      <span className="text-slate-500 ml-auto">+₹{addon.price}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <ToggleSwitch
            checked={form.isAvailable}
            onChange={(val) => setForm((p) => ({ ...p, isAvailable: val }))}
            label="Item visible & available for ordering"
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Item' : 'Create Item'}
            </Button>
          </div>
        </form>
      </Modal>

      <MenuRecipeModal
        menuItem={recipeTarget}
        onClose={() => setRecipeTarget(null)}
        onSaved={onReload}
      />
    </div>
  );
}
