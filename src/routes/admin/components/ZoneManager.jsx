import { useMemo, useState } from 'react';
import { Edit2, MapPin, Plus } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';

const EMPTY_ZONE = {
  name: '',
  description: '',
  sortOrder: '0',
  isActive: true,
};

export default function ZoneManager({ zones = [], onReload }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_ZONE);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [error, setError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_ZONE,
      sortOrder: String((zones?.length || 0) * 10),
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (zone) => {
    setEditing(zone);
    setForm({
      name: zone.name || '',
      description: zone.description || '',
      sortOrder: String(zone.sortOrder ?? 0),
      isActive: zone.isActive !== false,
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
        description: form.description.trim() || null,
        sortOrder: Number(form.sortOrder) || 0,
        isActive: Boolean(form.isActive),
      };
      if (editing) {
        await adminApi.updateZone(editing.id, payload);
      } else {
        await adminApi.createZone(payload);
      }
      await onReload();
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save zone');
    } finally {
      setSaving(false);
    }
  };

  const [actionError, setActionError] = useState('');

  const handleToggle = async (zone) => {
    setTogglingId(zone.id);
    setActionError('');
    try {
      await adminApi.updateZone(zone.id, { isActive: !zone.isActive });
      await onReload();
    } catch (err) {
      setActionError(err.response?.data?.error || err.response?.data?.message || 'Failed to update zone status');
    } finally {
      setTogglingId('');
    }
  };

  const filteredZones = useMemo(() => {
    const q = search.trim().toLowerCase();
    return zones.filter((z) => {
      if (statusFilter === 'ACTIVE' && !z.isActive) return false;
      if (statusFilter === 'INACTIVE' && z.isActive) return false;
      if (q) {
        const hay = `${z.name} ${z.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [zones, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Cafe Floor Zones ({zones.length})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize tables across rooms, patios, or pool lounges. Renaming a zone updates all linked tables.
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Zone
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
        placeholder="Search zones by name or description..."
        filters={[
          {
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { label: 'All Statuses', value: 'ALL' },
              { label: 'Active Only', value: 'ACTIVE' },
              { label: 'Inactive Only', value: 'INACTIVE' },
            ],
          },
        ]}
        onReset={() => {
          setSearch('');
          setStatusFilter('ALL');
        }}
      />

      {filteredZones.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
          {zones.length === 0
            ? 'No floor zones configured yet. Create your first zone (e.g. Main Floor, Garden).'
            : 'No zones match your search/filter criteria.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredZones.map((zone) => (
            <div
              key={zone.id}
              className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 ${
                !zone.isActive ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-brand shrink-0" />
                    <h3 className="font-bold text-sm truncate">{zone.name}</h3>
                  </div>
                  {zone.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {zone.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(zone)}
                    title="Edit zone"
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <ToggleSwitch
                    checked={zone.isActive}
                    disabled={togglingId === zone.id}
                    onChange={() => handleToggle(zone)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex items-center gap-2">
                  <Badge tone="neutral">{zone._count?.tables ?? 0} Tables</Badge>
                  <span className="text-slate-400">Order #{zone.sortOrder}</span>
                </div>
                <Badge tone={zone.isActive ? 'success' : 'danger'}>
                  {zone.isActive ? 'ACTIVE' : 'INACTIVE'}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Zone: ${editing.name}` : 'Create Floor Zone'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <Input
            label="Zone Name *"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Main Floor, Rooftop Patio, Snooker Room..."
          />

          <Input
            label="Description"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Optional seating notes or ambiance details"
          />

          <Input
            label="Display Sort Order"
            type="number"
            step="1"
            value={form.sortOrder}
            onChange={(e) => setForm((p) => ({ ...p, sortOrder: e.target.value }))}
            placeholder="0"
          />

          <ToggleSwitch
            checked={form.isActive}
            onChange={(val) => setForm((p) => ({ ...p, isActive: val }))}
            label="Zone active for floor & table assignment"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Zone' : 'Create Zone'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
