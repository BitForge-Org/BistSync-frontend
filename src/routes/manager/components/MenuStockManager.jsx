import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlaskConical, RefreshCw, Sparkles, UtensilsCrossed, Zap } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import Badge from '../../../components/ui/Badge';
import Button from '../../../components/ui/Button';
import DietIndicator from '../../../components/ui/DietIndicator';
import AvailabilityBadge from '../../../components/ui/AvailabilityBadge';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import MenuRecipeModal from '../../admin/components/MenuRecipeModal';

export default function MenuStockManager({ reloadSignal = 0 }) {
  const [menuItems, setMenuItems] = useState([]);
  const [addons, setAddons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState('');
  const [recipeTarget, setRecipeTarget] = useState(null);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [dietFilter, setDietFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL');

  const loadStock = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [menuData, addonData] = await Promise.all([
        adminApi.getMenu(),
        adminApi.getAddons(),
      ]);
      setMenuItems(Array.isArray(menuData) ? menuData : []);
      setAddons(Array.isArray(addonData) ? addonData : []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load cafe menu stock');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  useEffect(() => {
    if (reloadSignal > 0) {
      loadStock({ silent: true });
    }
  }, [reloadSignal, loadStock]);

  const handleToggleItem = async (item, nextAvailable) => {
    const key = `item:${item.id}`;
    setBusyKey(key);
    setError('');
    try {
      await adminApi.toggleMenu(item.id, nextAvailable);
      setMenuItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, isAvailable: nextAvailable } : m))
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update menu item availability');
    } finally {
      setBusyKey('');
    }
  };

  const handleToggleVariant = async (itemId, variant, nextAvailable) => {
    const key = `variant:${variant.id}`;
    setBusyKey(key);
    setError('');
    try {
      await adminApi.toggleVariant(variant.id, nextAvailable);
      setMenuItems((prev) =>
        prev.map((m) =>
          m.id !== itemId
            ? m
            : {
                ...m,
                variants: (m.variants || []).map((v) =>
                  v.id === variant.id ? { ...v, isAvailable: nextAvailable } : v
                ),
              }
        )
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update variant availability');
    } finally {
      setBusyKey('');
    }
  };

  const handleToggleAddon = async (addon, nextAvailable) => {
    const key = `addon:${addon.id}`;
    setBusyKey(key);
    setError('');
    try {
      await adminApi.toggleAddon(addon.id, nextAvailable);
      setAddons((prev) =>
        prev.map((a) => (a.id === addon.id ? { ...a, isAvailable: nextAvailable } : a))
      );
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update add-on availability');
    } finally {
      setBusyKey('');
    }
  };

  const categories = useMemo(
    () => ['ALL', ...new Set(menuItems.map((m) => m.category).filter(Boolean))],
    [menuItems]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) return false;
      if (dietFilter !== 'ALL' && item.dietType !== dietFilter) return false;
      if (stockFilter === 'ACTIVE' && !item.isAvailable) return false;
      if (stockFilter === 'OUT_OF_STOCK' && item.isAvailable) return false;
      if (q) {
        const hay = `${item.name} ${item.category || ''} ${item.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [menuItems, search, categoryFilter, dietFilter, stockFilter]);

  const filteredAddons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return addons.filter((a) => {
      if (stockFilter === 'ACTIVE' && !a.isAvailable) return false;
      if (stockFilter === 'OUT_OF_STOCK' && a.isAvailable) return false;
      if (q) {
        const hay = `${a.name} ${a.categoryName || a.category || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [addons, search, stockFilter]);

  const outOfStockCount = menuItems.filter((m) => !m.isAvailable).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-brand" />
            Menu Stock &amp; Availability
          </h2>
          <p className="text-xs text-slate-500">
            Mark dishes, variants, or add-ons Active or Out of Stock — updates Customer QR and Order drawers immediately.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone="success">{menuItems.length - outOfStockCount} Active</Badge>
          <Badge tone={outOfStockCount > 0 ? 'danger' : 'neutral'}>
            {outOfStockCount} Out of Stock
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => loadStock()}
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

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search menu items, categories, or add-ons..."
        filters={[
          {
            key: 'category',
            label: 'Category',
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: categories.map((c) => ({
              value: c,
              label: c === 'ALL' ? 'All Categories' : c,
            })),
          },
          {
            key: 'diet',
            label: 'Diet',
            value: dietFilter,
            onChange: setDietFilter,
            options: [
              { value: 'ALL', label: 'All Diets' },
              { value: 'VEG', label: 'Veg Only' },
              { value: 'NON_VEG', label: 'Non-Veg Only' },
            ],
          },
          {
            key: 'stock',
            label: 'Stock',
            value: stockFilter,
            onChange: setStockFilter,
            options: [
              { value: 'ALL', label: 'All Items' },
              { value: 'ACTIVE', label: 'Active Only' },
              { value: 'OUT_OF_STOCK', label: 'Out of Stock' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setCategoryFilter('ALL');
          setDietFilter('ALL');
          setStockFilter('ALL');
        }}
      />

      {loading ? (
        <div className="py-12 text-center text-xs text-slate-500">Loading menu availability...</div>
      ) : (
        <>
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-xs text-slate-400">
              No menu items match your filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                    item.isAvailable
                      ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                      : 'border-rose-300/70 dark:border-rose-900/50 bg-rose-50/30 dark:bg-rose-950/15 opacity-65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <DietIndicator dietType={item.dietType} />
                        <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {item.name}
                        </span>
                        <AvailabilityBadge isAvailable={Boolean(item.isAvailable)} />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                        <Badge tone="neutral">{item.category}</Badge>
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          ₹{Number(item.basePrice || 0).toFixed(0)}
                        </span>
                        {!item.requiresKitchen && (
                          <Badge tone="info">
                            <Zap className="w-2.5 h-2.5 mr-0.5" /> Direct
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
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRecipeTarget(item)}
                          className={`p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 ${
                            item.ingredientCount > 0 ? 'text-brand' : 'text-slate-400'
                          }`}
                          title="Manage Recipe & Raw Materials"
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                        </button>
                        <ToggleSwitch
                          checked={Boolean(item.isAvailable)}
                          disabled={busyKey === `item:${item.id}`}
                          onChange={(next) => handleToggleItem(item, next)}
                        />
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          item.isAvailable
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {item.isAvailable ? 'Active' : 'Out of Stock'}
                      </span>
                    </div>
                  </div>

                  {item.variants?.length > 0 && (
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Variants
                      </p>
                      <div className="space-y-1.5">
                        {item.variants.map((v) => (
                          <div
                            key={v.id}
                            className="flex items-center justify-between gap-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5"
                          >
                            <span className="font-medium truncate">
                              {v.name} · ₹{Number(v.price).toFixed(0)}
                            </span>
                            <ToggleSwitch
                              checked={Boolean(v.isAvailable)}
                              disabled={busyKey === `variant:${v.id}`}
                              onChange={(next) => handleToggleVariant(item.id, v, next)}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Shared Add-ons Stock */}
          {filteredAddons.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-brand" />
                Shared Add-ons Stock ({filteredAddons.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredAddons.map((addon) => (
                  <div
                    key={addon.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{addon.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {addon.categoryName || addon.category || 'Extras'} · +₹
                        {Number(addon.price || 0).toFixed(0)}
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(addon.isAvailable)}
                      disabled={busyKey === `addon:${addon.id}`}
                      onChange={(next) => handleToggleAddon(addon, next)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <MenuRecipeModal
        menuItem={recipeTarget}
        onClose={() => setRecipeTarget(null)}
        onSaved={() => loadStock({ silent: true })}
      />
    </div>
  );
}
