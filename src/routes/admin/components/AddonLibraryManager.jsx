import { useMemo, useState } from 'react';
import { Edit2, Lock, Plus, Tag } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';

const EMPTY_ADDON = {
  name: '',
  categoryId: '',
  category: 'Extras',
  price: '',
  isAvailable: true,
};

const EMPTY_CATEGORY = {
  name: '',
  sortOrder: '0',
  isActive: true,
};

export default function AddonLibraryManager({ addons, addonCategories = [], onReload }) {
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('ALL');
  const [availFilter, setAvailFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_ADDON);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [error, setError] = useState('');

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState(EMPTY_CATEGORY);
  const [savingCat, setSavingCat] = useState(false);
  const [catError, setCatError] = useState('');

  const categoryChoices = useMemo(() => {
    if (addonCategories.length > 0) return addonCategories;
    const seen = new Set(addons.map((a) => a.category).filter(Boolean));
    return Array.from(seen).map((name) => ({ id: '', name, cafeId: null, isActive: true }));
  }, [addonCategories, addons]);

  const filterCategoryOptions = useMemo(() => {
    const names = new Set([
      ...addonCategories.map((c) => c.name),
      ...addons.map((a) => a.categoryRef?.name || a.category),
    ]);
    return Array.from(names).filter(Boolean);
  }, [addonCategories, addons]);

  const openCreate = () => {
    const firstActive = categoryChoices.find((c) => c.isActive !== false) || categoryChoices[0];
    setEditing(null);
    setForm({
      ...EMPTY_ADDON,
      categoryId: firstActive?.id || '',
      category: firstActive?.name || 'Extras',
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (addon) => {
    const matched =
      addonCategories.find((c) => c.id === addon.categoryId) ||
      addonCategories.find(
        (c) => c.name.toLowerCase() === String(addon.category || '').toLowerCase()
      );
    setEditing(addon);
    setForm({
      name: addon.name,
      categoryId: matched?.id || addon.categoryId || '',
      category: matched?.name || addon.category || 'Extras',
      price: String(addon.price),
      isAvailable: addon.isAvailable,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        ...(form.categoryId ? { categoryId: form.categoryId } : {}),
        category: form.category.trim() || 'Extras',
        price: Number(form.price),
        isAvailable: form.isAvailable,
      };
      if (editing) {
        await adminApi.updateAddon(editing.id, payload);
      } else {
        await adminApi.createAddon(payload);
      }
      await onReload();
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save add-on');
    } finally {
      setSaving(false);
    }
  };

  const [actionError, setActionError] = useState('');

  const handleToggle = async (addon) => {
    setTogglingId(addon.id);
    setActionError('');
    try {
      await adminApi.toggleAddon(addon.id, !addon.isAvailable);
      await onReload();
    } catch (err) {
      setActionError(err.response?.data?.error || err.response?.data?.message || 'Failed to update add-on status');
    } finally {
      setTogglingId(null);
    }
  };

  const openCreateCategory = () => {
    setEditingCat(null);
    setCatForm({
      ...EMPTY_CATEGORY,
      sortOrder: String(addonCategories.length * 10),
    });
    setCatError('');
    setCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCat(cat);
    setCatForm({
      name: cat.name,
      sortOrder: String(cat.sortOrder ?? 0),
      isActive: cat.isActive !== false,
    });
    setCatError('');
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setCatError('');
    setSavingCat(true);
    try {
      const payload = {
        name: catForm.name.trim(),
        sortOrder: Number(catForm.sortOrder) || 0,
        isActive: Boolean(catForm.isActive),
      };
      if (editingCat) {
        await adminApi.updateAddonCategory(editingCat.id, payload);
      } else {
        await adminApi.createAddonCategory(payload);
      }
      await onReload();
      setCatModalOpen(false);
    } catch (err) {
      setCatError(err.response?.data?.error || 'Failed to save add-on category');
    } finally {
      setSavingCat(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return addons.filter((a) => {
      const catName = a.categoryRef?.name || a.category || '';
      if (filterCat !== 'ALL' && catName !== filterCat) return false;
      if (availFilter === 'AVAILABLE' && !a.isAvailable) return false;
      if (availFilter === 'UNAVAILABLE' && a.isAvailable) return false;
      if (q) {
        const hay = `${a.name} ${catName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [addons, filterCat, availFilter, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Shared Cafe Add-on Library ({addons.length})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Link reusable add-ons across multiple dishes. Organize with platform templates or custom cafe categories.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={openCreateCategory}>
            <Tag className="h-4 w-4" />
            New Category
          </Button>
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Add-on
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError('')} className="text-xs font-bold underline shrink-0">Dismiss</button>
        </div>
      )}

      {addonCategories.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Add-on Categories ({addonCategories.length})
            </h3>
            <span className="text-[11px] text-slate-400">
              Platform templates are locked; custom cafe categories can be edited.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {addonCategories.map((cat) => {
              const isPlatform = cat.cafeId === null;
              return (
                <div
                  key={cat.id}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs ${
                    cat.isActive === false
                      ? 'border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50 dark:bg-slate-950'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60'
                  }`}
                >
                  {isPlatform && (
                    <Lock className="h-3 w-3 text-slate-400" title="Platform Template" />
                  )}
                  <span className="font-semibold">{cat.name}</span>
                  <span className="text-slate-400">({cat._count?.addons ?? 0})</span>
                  {isPlatform ? (
                    <Badge tone="neutral">Template</Badge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openEditCategory(cat)}
                      className="ml-1 rounded p-0.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                      title="Edit cafe category"
                    >
                      <Edit2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search add-ons by name or category..."
        filters={[
          {
            label: 'Category',
            value: filterCat,
            onChange: setFilterCat,
            options: [
              { label: 'All Categories', value: 'ALL' },
              ...filterCategoryOptions.map((c) => ({ label: c, value: c })),
            ],
          },
          {
            label: 'Availability',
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
          setAvailFilter('ALL');
        }}
      />

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
          {addons.length === 0
            ? 'No add-ons created yet.'
            : 'No add-ons match your search/filter criteria.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((addon) => (
            <div
              key={addon.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate">{addon.name}</span>
                  <Badge tone="neutral">{addon.categoryRef?.name || addon.category}</Badge>
                </div>
                <div className="text-xs font-medium text-slate-500">
                  + ₹{Number(addon.price).toFixed(2)}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ToggleSwitch
                  checked={addon.isAvailable}
                  disabled={togglingId === addon.id}
                  onChange={() => handleToggle(addon)}
                />
                <button
                  type="button"
                  onClick={() => openEdit(addon)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Edit add-on"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Add-on: ${editing.name}` : 'Create Shared Cafe Add-on'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <Input
            label="Add-on Name *"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Oat Milk / Extra Cheese"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              {addonCategories.length > 0 ? (
                <select
                  value={form.categoryId}
                  onChange={(e) => {
                    const selected = addonCategories.find((c) => c.id === e.target.value);
                    setForm((p) => ({
                      ...p,
                      categoryId: e.target.value,
                      category: selected?.name || p.category,
                    }));
                  }}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                >
                  {addonCategories.map((c) => (
                    <option
                      key={c.id}
                      value={c.id}
                      disabled={c.isActive === false && c.id !== form.categoryId}
                    >
                      {c.name} {c.cafeId === null ? '(Template)' : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  placeholder="Extras"
                />
              )}
            </div>
            <Input
              label="Price (₹) *"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.price}
              onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
              placeholder="40"
            />
          </div>

          <ToggleSwitch
            checked={form.isAvailable}
            onChange={(val) => setForm((p) => ({ ...p, isAvailable: val }))}
            label="Available for ordering"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Add-on'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? `Edit Category: ${editingCat.name}` : 'Create Cafe Add-on Category'}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {catError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm text-red-600 dark:text-red-300">
              {catError}
            </div>
          )}

          <Input
            label="Category Name *"
            required
            value={catForm.name}
            onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Syrups & Flavors"
          />

          <Input
            label="Sort Order"
            type="number"
            step="1"
            value={catForm.sortOrder}
            onChange={(e) => setCatForm((p) => ({ ...p, sortOrder: e.target.value }))}
          />

          <ToggleSwitch
            checked={catForm.isActive}
            onChange={(val) => setCatForm((p) => ({ ...p, isActive: val }))}
            label="Category active"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCatModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingCat}>
              {editingCat ? 'Save Category' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
