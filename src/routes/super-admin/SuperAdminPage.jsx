import { useEffect, useState, useCallback, useMemo } from 'react';
import { Plus, Tag } from 'lucide-react';
import { superAdminApi } from '../../api/superAdmin.api';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import ToggleSwitch from '../../components/ui/ToggleSwitch';
import SearchFilterBar from '../../components/ui/SearchFilterBar';
import SuperAdminLayout from './SuperAdminLayout';
import CafeListTable from './components/CafeListTable';
import OnboardCafeModal from './components/OnboardCafeModal';
import EditCafeModal from './components/EditCafeModal';
import AuditLogViewer from './components/AuditLogViewer';

const EMPTY_TEMPLATE_CAT = {
  name: '',
  sortOrder: '0',
  isActive: true,
};

export default function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState('cafes');
  const [cafes, setCafes] = useState([]);
  const [cafeSearch, setCafeSearch] = useState('');
  const [cafeStatusFilter, setCafeStatusFilter] = useState('ALL');
  const [cafeKdsFilter, setCafeKdsFilter] = useState('ALL');

  const [addonCategories, setAddonCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [demoRequests, setDemoRequests] = useState([]);
  const [loadingDemos, setLoadingDemos] = useState(false);
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catForm, setCatForm] = useState(EMPTY_TEMPLATE_CAT);
  const [savingCat, setSavingCat] = useState(false);
  const [catError, setCatError] = useState('');

  const [logs, setLogs] = useState([]);
  const [filterCafeId, setFilterCafeId] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [loadingCafes, setLoadingCafes] = useState(true);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [isOnboardOpen, setIsOnboardOpen] = useState(false);
  const [editingCafeId, setEditingCafeId] = useState(null);
  const [error, setError] = useState('');

  const loadCafes = useCallback(async () => {
    setLoadingCafes(true);
    setError('');
    try {
      const data = await superAdminApi.getCafes();
      setCafes(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load cafes');
    } finally {
      setLoadingCafes(false);
    }
  }, []);

  const loadAddonCategories = useCallback(async () => {
    setLoadingCategories(true);
    setError('');
    try {
      const data = await superAdminApi.getAddonCategories();
      setAddonCategories(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load global add-on categories');
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  const loadLogs = useCallback(async (cafeId = '', action = '') => {
    setLoadingLogs(true);
    setError('');
    try {
      const params = {};
      if (cafeId) params.cafeId = cafeId;
      if (action) params.action = action;
      const data = await superAdminApi.getAuditLogs(params);
      setLogs(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load audit logs');
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  const loadDemoRequests = useCallback(async () => {
    setLoadingDemos(true);
    setError('');
    try {
      const data = await superAdminApi.getDemoRequests();
      setDemoRequests(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load demo requests');
    } finally {
      setLoadingDemos(false);
    }
  }, []);

  const handleUpdateDemoStatus = async (id, status) => {
    try {
      const updated = await superAdminApi.updateDemoRequest(id, { status });
      setDemoRequests((prev) => prev.map((d) => (d.id === id ? updated : d)));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update demo request status');
    }
  };

  useEffect(() => {
    loadCafes();
  }, [loadCafes]);

  useEffect(() => {
    if (activeTab === 'addon-categories') {
      loadAddonCategories();
    } else if (activeTab === 'demo-requests') {
      loadDemoRequests();
    } else if (activeTab === 'audit') {
      loadLogs(filterCafeId, filterAction);
    }
  }, [activeTab, filterCafeId, filterAction, loadAddonCategories, loadDemoRequests, loadLogs]);

  const filteredCafes = useMemo(() => {
    const q = cafeSearch.trim().toLowerCase();
    return cafes.filter((c) => {
      if (cafeStatusFilter === 'ACTIVE' && !c.isActive) return false;
      if (cafeStatusFilter === 'INACTIVE' && c.isActive) return false;
      if (cafeKdsFilter !== 'ALL' && c.kdsMode !== cafeKdsFilter) return false;
      if (q) {
        const hay = `${c.name} ${c.address || ''} ${c.contactPhone || ''} ${c.upiId || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cafes, cafeSearch, cafeStatusFilter, cafeKdsFilter]);

  const handleToggleStatus = async (cafe) => {
    const nextActive = !cafe.isActive;
    if (
      !nextActive &&
      !window.confirm(
        `Deactivate "${cafe.name}"? Staff sessions will be revoked immediately; existing open guest tables remain in exit grace until checkout.`
      )
    ) {
      return;
    }

    setError('');
    setTogglingId(cafe.id);
    try {
      const res = await superAdminApi.updateCafeStatus(cafe.id, {
        isActive: nextActive,
        reason: nextActive ? 'Activated via Super Admin UI' : 'Deactivated via Super Admin UI',
      });
      setCafes((prev) => prev.map((c) => (c.id === cafe.id ? { ...c, ...res.cafe } : c)));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update cafe status');
    } finally {
      setTogglingId(null);
    }
  };

  const handleCreateCafe = async (payload) => {
    await superAdminApi.createCafe(payload);
    await loadCafes();
  };

  const handleInspectCafeLogs = (cafeId) => {
    setFilterCafeId(cafeId);
    setActiveTab('audit');
  };

  const handleCreateGlobalCategory = async (e) => {
    e.preventDefault();
    setCatError('');
    setSavingCat(true);
    try {
      await superAdminApi.createGlobalAddonCategory({
        name: catForm.name.trim(),
        sortOrder: Number(catForm.sortOrder) || 0,
        isActive: Boolean(catForm.isActive),
      });
      await loadAddonCategories();
      setCatForm(EMPTY_TEMPLATE_CAT);
      setCatModalOpen(false);
    } catch (err) {
      setCatError(err.response?.data?.error || 'Failed to create template category');
    } finally {
      setSavingCat(false);
    }
  };

  return (
    <SuperAdminLayout activeTab={activeTab} onTabChange={setActiveTab}>
      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      {activeTab === 'cafes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">Registered Cafes ({cafes.length})</h2>
              <p className="text-xs text-gray-500">
                Toggle cafe operational status, edit settings, or onboard new tenants.
              </p>
            </div>
            <Button onClick={() => setIsOnboardOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" />
              Onboard New Cafe
            </Button>
          </div>

          <SearchFilterBar
            searchValue={cafeSearch}
            onSearchChange={setCafeSearch}
            placeholder="Search cafes by name, address, phone, or UPI ID..."
            filters={[
              {
                label: 'Status',
                value: cafeStatusFilter,
                onChange: setCafeStatusFilter,
                options: [
                  { label: 'All Statuses', value: 'ALL' },
                  { label: 'Active Only', value: 'ACTIVE' },
                  { label: 'Inactive Only', value: 'INACTIVE' },
                ],
              },
              {
                label: 'KDS Mode',
                value: cafeKdsFilter,
                onChange: setCafeKdsFilter,
                options: [
                  { label: 'All KDS Modes', value: 'ALL' },
                  { label: 'Single Queue', value: 'SINGLE' },
                  { label: 'Veg / Non-Veg', value: 'VEG_NONVEG' },
                  { label: 'Category Split', value: 'CATEGORY_SPLIT' },
                ],
              },
            ]}
            onReset={() => {
              setCafeSearch('');
              setCafeStatusFilter('ALL');
              setCafeKdsFilter('ALL');
            }}
          />

          {loadingCafes ? (
            <div className="p-10 text-center text-sm text-gray-500">Loading cafes...</div>
          ) : (
            <CafeListTable
              cafes={filteredCafes}
              togglingId={togglingId}
              onToggleStatus={handleToggleStatus}
              onInspectLogs={handleInspectCafeLogs}
              onEditCafe={setEditingCafeId}
            />
          )}

          <OnboardCafeModal
            isOpen={isOnboardOpen}
            onClose={() => setIsOnboardOpen(false)}
            onSubmit={handleCreateCafe}
          />

          <EditCafeModal
            cafeId={editingCafeId}
            onClose={() => setEditingCafeId(null)}
            onSaved={loadCafes}
          />
        </div>
      )}

      {activeTab === 'addon-categories' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">
                Global Add-on Template Categories ({addonCategories.length})
              </h2>
              <p className="text-xs text-gray-500">
                Platform-wide add-on categories inherited by every cafe in their Shared Add-on Library.
              </p>
            </div>
            <Button
              onClick={() => {
                setCatForm({
                  ...EMPTY_TEMPLATE_CAT,
                  sortOrder: String(addonCategories.length * 10),
                });
                setCatError('');
                setCatModalOpen(true);
              }}
            >
              <Tag className="w-4 h-4 mr-1.5" />
              New Global Category
            </Button>
          </div>

          {loadingCategories ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Loading template categories...
            </div>
          ) : addonCategories.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
              No platform template categories found yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {addonCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate">{cat.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Sort #{cat.sortOrder} · {cat._count?.addons ?? 0} addons linked
                    </div>
                  </div>
                  <Badge tone={cat.isActive ? 'success' : 'neutral'}>
                    {cat.isActive ? 'TEMPLATE ACTIVE' : 'INACTIVE'}
                  </Badge>
                </div>
              ))}
            </div>
          )}

          <Modal
            open={catModalOpen}
            onClose={() => setCatModalOpen(false)}
            title="Create Global Template Add-on Category"
          >
            <form onSubmit={handleCreateGlobalCategory} className="space-y-4">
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
                placeholder="Beverage Boosters / Dips & Spreads"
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
                label="Template active for all cafes"
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setCatModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={savingCat}>
                  Create Template Category
                </Button>
              </div>
            </form>
          </Modal>
        </div>
      )}

      {activeTab === 'demo-requests' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold">Free Demo Requests ({demoRequests.length})</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Leads submitted from the TabCore.Tech home page.
            </p>
          </div>
          {loadingDemos ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
              Loading demo requests...
            </div>
          ) : demoRequests.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
              No demo requests yet.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">Business</th>
                      <th className="px-4 py-2.5">Phone</th>
                      <th className="px-4 py-2.5">Setup</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {demoRequests.map((req) => (
                      <tr key={req.id}>
                        <td className="px-4 py-2.5 text-xs text-slate-500">
                          {new Date(req.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-2.5 font-semibold">{req.name}</td>
                        <td className="px-4 py-2.5">{req.businessName}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{req.phone}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone="neutral">{req.deployment}</Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          <select
                            value={req.status}
                            onChange={(e) => handleUpdateDemoStatus(req.id, e.target.value)}
                            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-xs font-semibold"
                          >
                            <option value="NEW">NEW</option>
                            <option value="CONTACTED">CONTACTED</option>
                            <option value="CONVERTED">CONVERTED</option>
                            <option value="ARCHIVED">ARCHIVED</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'audit' && (
        <AuditLogViewer
          logs={logs}
          cafes={cafes}
          selectedCafeId={filterCafeId}
          selectedAction={filterAction}
          onFilterCafe={setFilterCafeId}
          onFilterAction={setFilterAction}
          loading={loadingLogs}
        />
      )}
    </SuperAdminLayout>
  );
}
