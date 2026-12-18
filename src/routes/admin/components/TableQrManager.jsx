import { useMemo, useState } from 'react';
import { Copy, Check, Download, Edit2, Plus, Printer, RefreshCw, Users, MapPin } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import { useAuth } from '../../../contexts/AuthContext';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import SafeImage from '../../../components/ui/SafeImage';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';

const EMPTY_TABLE = {
  tableCode: '',
  type: 'REGULAR',
  zoneId: '',
  zone: 'Main Floor',
  seatingCapacity: '4',
  hourlyRate: '',
};

export default function TableQrManager({ tables, zones = [], onReload }) {
  const { cafe } = useAuth();
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [tentTable, setTentTable] = useState(null);
  const [form, setForm] = useState(EMPTY_TABLE);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [error, setError] = useState('');

  const activeZones = useMemo(() => zones.filter((z) => z.isActive), [zones]);
  const zoneOptions = useMemo(() => {
    const names = new Set([
      ...zones.map((z) => z.name),
      ...tables.map((t) => t.zone || 'Main Floor'),
    ]);
    return Array.from(names).filter(Boolean);
  }, [zones, tables]);

  const filteredTables = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tables.filter((t) => {
      const tableZone = t.zoneRef?.name || t.zone || 'Main Floor';
      if (zoneFilter !== 'ALL' && tableZone !== zoneFilter) return false;
      if (typeFilter !== 'ALL' && t.type !== typeFilter) return false;
      if (statusFilter === 'ACTIVE' && !t.isActive) return false;
      if (statusFilter === 'INACTIVE' && t.isActive) return false;
      if (q) {
        const hay = `${t.tableCode} ${tableZone} ${t.type}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tables, search, zoneFilter, typeFilter, statusFilter]);

  const openCreate = () => {
    const defaultZone = activeZones[0] || zones[0] || null;
    setEditingTable(null);
    setForm({
      ...EMPTY_TABLE,
      zoneId: defaultZone?.id || '',
      zone: defaultZone?.name || 'Main Floor',
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (table) => {
    const matchedZone =
      zones.find((z) => z.id === table.zoneId) ||
      zones.find((z) => z.name === (table.zone || 'Main Floor'));
    setEditingTable(table);
    setForm({
      tableCode: table.tableCode,
      type: table.type,
      zoneId: matchedZone?.id || table.zoneId || '',
      zone: matchedZone?.name || table.zone || 'Main Floor',
      seatingCapacity: String(table.seatingCapacity || 4),
      hourlyRate: table.hourlyRate ? String(table.hourlyRate) : '',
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
        tableCode: form.tableCode.trim(),
        type: form.type,
        ...(form.zoneId ? { zoneId: form.zoneId } : {}),
        zone: form.zone.trim() || 'Main Floor',
        seatingCapacity: Number(form.seatingCapacity) || 4,
        hourlyRate: form.type === 'POOL' ? Number(form.hourlyRate) : 0,
      };
      if (editingTable) {
        await adminApi.updateTable(editingTable.id, payload);
      } else {
        await adminApi.createTable(payload);
      }
      await onReload();
      setForm(EMPTY_TABLE);
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save table');
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerateQr = async (table) => {
    if (
      !window.confirm(
        `Rotate QR token for ${table.tableCode}? Previously printed QR stickers for this table will stop working immediately.`
      )
    ) {
      return;
    }
    setBusyId(table.id);
    try {
      await adminApi.regenerateQr(table.id);
      await onReload();
    } finally {
      setBusyId('');
    }
  };

  const [actionError, setActionError] = useState('');

  const handleToggleActive = async (table) => {
    setBusyId(table.id);
    setActionError('');
    try {
      await adminApi.updateTable(table.id, { isActive: !table.isActive });
      await onReload();
    } catch (err) {
      setActionError(err.response?.data?.error || err.response?.data?.message || 'Failed to update table status');
    } finally {
      setBusyId('');
    }
  };

  const handleCopyUrl = async (table) => {
    try {
      await navigator.clipboard.writeText(table.qrUrl);
      setCopiedId(table.id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Tables, Zones &amp; Printable QR ({tables.length})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Assign floor zones and seating capacities, download QR stickers, or rotate compromised tokens.
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          New Table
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
        placeholder="Search tables by code or zone..."
        filters={[
          {
            label: 'Zone',
            value: zoneFilter,
            onChange: setZoneFilter,
            options: [
              { label: 'All Zones', value: 'ALL' },
              ...zoneOptions.map((z) => ({ label: z, value: z })),
            ],
          },
          {
            label: 'Type',
            value: typeFilter,
            onChange: setTypeFilter,
            options: [
              { label: 'All Types', value: 'ALL' },
              { label: 'Regular Tables', value: 'REGULAR' },
              { label: 'Pool Tables', value: 'POOL' },
            ],
          },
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
          setZoneFilter('ALL');
          setTypeFilter('ALL');
          setStatusFilter('ALL');
        }}
      />

      {filteredTables.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
          {tables.length === 0 ? 'No tables added yet.' : 'No tables match your search/filter criteria.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTables.map((table) => (
            <div
              key={table.id}
              className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3 ${
                !table.isActive ? 'opacity-65' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-base font-bold">{table.tableCode}</span>
                  <Badge tone={table.type === 'POOL' ? 'brand' : 'neutral'}>{table.type}</Badge>
                  {table.planLocked && <Badge tone="warning">Plan Locked</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(table)}
                    title="Edit table & zone"
                    className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <ToggleSwitch
                    checked={table.isActive}
                    disabled={busyId === table.id}
                    onChange={() => handleToggleActive(table)}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium">
                  <MapPin className="h-3 w-3 text-brand" />
                  {table.zone || 'Main Floor'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-medium">
                  <Users className="h-3 w-3" />
                  {table.seatingCapacity || 4} Seats
                </span>
              </div>

              {table.type === 'POOL' && (
                <p className="text-xs font-medium text-brand">
                  Pool Rate: ₹{Number(table.hourlyRate).toFixed(2)} / hour
                </p>
              )}

              <div className="flex justify-center rounded-xl bg-slate-50 dark:bg-slate-950 p-3 border border-slate-100 dark:border-slate-800">
                {table.qrDataUrl ? (
                  <img
                    src={table.qrDataUrl}
                    alt={`QR for ${table.tableCode}`}
                    className="h-40 w-40 rounded-lg bg-white p-1"
                  />
                ) : (
                  <div className="h-40 w-40 flex items-center justify-center text-xs text-slate-400">
                    QR unavailable
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5">
                <span className="text-[11px] font-mono text-slate-600 dark:text-slate-300 truncate flex-1">
                  {table.qrUrl}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(table)}
                  className="text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
                  title="Copy QR URL"
                >
                  {copiedId === table.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={table.qrDataUrl}
                  download={`${table.tableCode}-QR.png`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand px-2.5 py-2 text-xs font-medium text-white hover:opacity-90 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  PNG
                </a>
                {table.qrDataUrl && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setTentTable(table)}
                    title="Print table tent standee card"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Table Tent
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busyId === table.id}
                  onClick={() => handleRegenerateQr(table)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Rotate
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTable ? `Edit Table: ${editingTable.tableCode}` : 'Create Table & QR Code'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Table Code *"
              required
              value={form.tableCode}
              onChange={(e) => setForm((p) => ({ ...p, tableCode: e.target.value }))}
              placeholder="T03 or Pool002"
            />
            <Input
              label="Seating Capacity *"
              type="number"
              min="1"
              step="1"
              required
              value={form.seatingCapacity}
              onChange={(e) => setForm((p) => ({ ...p, seatingCapacity: e.target.value }))}
              placeholder="4"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Zone / Floor *
            </label>
            {zones.length > 0 ? (
              <select
                required
                value={form.zoneId}
                onChange={(e) => {
                  const selected = zones.find((z) => z.id === e.target.value);
                  setForm((p) => ({
                    ...p,
                    zoneId: e.target.value,
                    zone: selected?.name || p.zone,
                  }));
                }}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="">Select a floor zone...</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id} disabled={!z.isActive && z.id !== form.zoneId}>
                    {z.name} {!z.isActive ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                required
                value={form.zone}
                onChange={(e) => setForm((p) => ({ ...p, zone: e.target.value }))}
                placeholder="Main Floor, Garden, Club Lounge..."
              />
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Table Type
            </label>
            <select
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="REGULAR">Regular Cafe Table</option>
              <option value="POOL">Pool Table (Timed)</option>
            </select>
          </div>

          {form.type === 'POOL' && (
            <Input
              label="Hourly Pool Rate (₹) *"
              type="number"
              min="1"
              step="1"
              required
              value={form.hourlyRate}
              onChange={(e) => setForm((p) => ({ ...p, hourlyRate: e.target.value }))}
              placeholder="300"
            />
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editingTable ? 'Save Table' : 'Create Table'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(tentTable)}
        onClose={() => setTentTable(null)}
        title={tentTable ? `Printable Table Tent — ${tentTable.tableCode}` : 'Print Table Tent'}
        maxWidth="max-w-lg"
      >
        {tentTable && (
          <div className="space-y-4">
            <style>{`
              @media print {
                @page { margin: 10mm; }
                body * { visibility: hidden !important; }
                #printable-table-tent, #printable-table-tent * { visibility: visible !important; }
                #printable-table-tent {
                  position: fixed !important;
                  left: 50% !important;
                  top: 50% !important;
                  transform: translate(-50%, -50%) !important;
                  width: 90mm !important;
                  background: #ffffff !important;
                  color: #0f172a !important;
                  box-shadow: none !important;
                }
              }
            `}</style>

            <div className="flex justify-center bg-slate-100 dark:bg-slate-800/70 p-4 rounded-2xl">
              <div
                id="printable-table-tent"
                className="w-72 rounded-2xl border-2 border-slate-900 bg-white text-slate-900 overflow-hidden shadow-md text-center"
              >
                <div className="bg-brand px-4 py-3 text-white flex items-center justify-center gap-2.5">
                  <SafeImage
                    src={cafe?.logoUrl}
                    alt={cafe?.name || 'Cafe Logo'}
                    variant="cafe"
                    className="w-8 h-8 rounded-lg bg-white/15 object-cover shrink-0"
                  />
                  <div className="text-left min-w-0">
                    <div className="text-sm font-extrabold leading-tight truncate">
                      {cafe?.name || 'Cue & Brew Cafe'}
                    </div>
                    <div className="text-[10px] opacity-90 truncate">
                      {tentTable.zoneRef?.name || tentTable.zone || 'Main Floor'}
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white px-4 py-1 text-base font-extrabold tracking-wide">
                    TABLE {tentTable.tableCode}
                  </div>

                  {tentTable.type === 'POOL' && (
                    <div className="text-xs font-bold text-indigo-700">
                      Pool Lounge · ₹{Number(tentTable.hourlyRate || 0).toFixed(0)}/hr
                    </div>
                  )}

                  <div className="flex justify-center">
                    <img
                      src={tentTable.qrDataUrl}
                      alt={`QR for ${tentTable.tableCode}`}
                      className="w-44 h-44 rounded-xl border border-slate-200 p-1.5 bg-white"
                    />
                  </div>

                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                      Scan to View Menu &amp; Order
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Order straight to your table · Track live status · Pay easily
                    </div>
                  </div>

                  <div className="pt-2 border-t border-dashed border-slate-300 text-[9px] font-semibold text-slate-500">
                    Powered by jusTpoS.india
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setTentTable(null)}>
                Close
              </Button>
              <Button type="button" onClick={() => window.print()}>
                <Printer className="w-4 h-4 mr-1.5" /> Print Table Tent
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
