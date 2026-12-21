import { useEffect, useState } from 'react';
import { superAdminApi } from '../../../api/superAdmin.api';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import Badge from '../../../components/ui/Badge';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import SafeImage from '../../../components/ui/SafeImage';

export default function EditCafeModal({ cafeId, onClose, onSaved }) {
  const [tab, setTab] = useState('settings');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [details, setDetails] = useState(null);
  const [form, setForm] = useState({
    name: '',
    address: '',
    contactPhone: '',
    contactEmail: '',
    upiId: '',
    backupUpiId: '',
    gstEnabled: false,
    taxInclusive: false,
    kdsMode: 'VEG_NONVEG',
    staffCancelPin: '1234',
    logoUrl: '',
    primaryColor: '#D97706',
    themeMode: 'LIGHT',
    planName: 'PRO',
    slug: '',
    planExpiresAt: '',
    maxTables: '25',
    maxOperationalUsers: '15',
    enablePool: true,
    enableInventory: true,
    enableWallet: true,
    enableAttendance: true,
    enableExpenses: true,
    enableLoyalty: true,
    enableSuppliers: true,
    enableWhatsApp: true,
    requireQrGeofence: false,
    qrGeofenceMode: 'SOFT_BYPASS',
    geoLat: '',
    geoLng: '',
    geoRadiusMeters: '150',
    requireStaffIpCheck: false,
    allowedPublicIps: '',
  });

  useEffect(() => {
    if (!cafeId) return;
    let active = true;
    setTab('settings');
    setError('');
    setLoading(true);
    superAdminApi
      .getCafeById(cafeId)
      .then((data) => {
        if (!active) return;
        setDetails(data);
        setForm({
          name: data.name || '',
          slug: data.slug || '',
          address: data.address || '',
          contactPhone: data.contactPhone || '',
          contactEmail: data.contactEmail || '',
          upiId: data.upiId || '',
          backupUpiId: data.backupUpiId || '',
          gstEnabled: Boolean(data.gstEnabled),
          taxInclusive: Boolean(data.taxInclusive),
          kdsMode: data.kdsMode || 'VEG_NONVEG',
          staffCancelPin: data.staffCancelPin || '1234',
          logoUrl: data.logoUrl || '',
          primaryColor: data.primaryColor || '#D97706',
          themeMode: data.themeMode || 'LIGHT',
          planName: data.planName || 'PRO',
          planExpiresAt: data.planExpiresAt ? String(data.planExpiresAt).slice(0, 10) : '',
          maxTables: String(data.maxTables ?? 25),
          maxOperationalUsers: String(data.maxOperationalUsers ?? 15),
          enablePool: data.enablePool !== false,
          enableInventory: data.enableInventory !== false,
          enableWallet: data.enableWallet !== false,
          enableAttendance: data.enableAttendance !== false,
          enableExpenses: data.enableExpenses !== false,
          enableLoyalty: data.enableLoyalty !== false,
          enableSuppliers: data.enableSuppliers !== false,
          enableWhatsApp: data.enableWhatsApp !== false,
          requireQrGeofence: Boolean(data.requireQrGeofence),
          qrGeofenceMode: data.qrGeofenceMode || 'SOFT_BYPASS',
          geoLat: data.geoLat !== null && data.geoLat !== undefined ? String(data.geoLat) : '',
          geoLng: data.geoLng !== null && data.geoLng !== undefined ? String(data.geoLng) : '',
          geoRadiusMeters: String(data.geoRadiusMeters ?? 150),
          requireStaffIpCheck: Boolean(data.requireStaffIpCheck),
          allowedPublicIps: data.allowedPublicIps || '',
        });
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.error || 'Failed to load cafe details');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cafeId]);

  if (!cafeId) return null;

  const updateField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        maxTables: Number(form.maxTables) || 25,
        maxOperationalUsers: Number(form.maxOperationalUsers) || 15,
        planExpiresAt: form.planExpiresAt ? new Date(`${form.planExpiresAt}T23:59:59.000Z`).toISOString() : null,
        geoLat: form.geoLat !== '' ? Number(form.geoLat) : null,
        geoLng: form.geoLng !== '' ? Number(form.geoLng) : null,
        geoRadiusMeters: Number(form.geoRadiusMeters) || 150,
      };
      await superAdminApi.updateCafe(cafeId, payload);
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update cafe settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(cafeId)}
      onClose={onClose}
      title={details ? `Manage Cafe: ${details.name}` : 'Manage Cafe'}
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading cafe configuration...</div>
      ) : (
        <div className="space-y-4">
          <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'settings'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Settings &amp; Branding
            </button>
            <button
              type="button"
              onClick={() => setTab('plan')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'plan'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              SaaS Plan &amp; Security
            </button>
            <button
              type="button"
              onClick={() => setTab('activity')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                tab === 'activity'
                  ? 'bg-amber-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Staff ({details?.users?.length || 0}) &amp; Logs ({details?.recentLogs?.length || 0})
            </button>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          {tab === 'settings' ? (
            <form onSubmit={handleSubmit} className="max-h-[68vh] overflow-y-auto pr-1 space-y-4">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={form.logoUrl}
                  alt={form.name || 'Cafe Logo'}
                  kind="cafe"
                  className="h-14 w-14 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                />
                <Input
                  label="Logo URL"
                  value={form.logoUrl}
                  onChange={(e) => updateField('logoUrl', e.target.value)}
                  placeholder="https://example.com/logo.png or /uploads/..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Cafe Name *"
                  required
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                />
                <Input
                  label="Contact Phone"
                  value={form.contactPhone}
                  onChange={(e) => updateField('contactPhone', e.target.value)}
                />
                <Input
                  label="Contact Email"
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) => updateField('contactEmail', e.target.value)}
                />
                <div className="sm:col-span-2">
                  {details?.slug ? (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5">
                      <span className="block text-xs font-semibold text-slate-500">
                        Subdomain Slug (Locked · Permanent)
                      </span>
                      <p className="mt-0.5 font-mono text-sm font-bold text-teal-600">
                        https://{details.slug}.tabcore.tech
                      </p>
                    </div>
                  ) : (
                    <>
                      <Input
                        label="Subdomain Slug (One-Time Only)"
                        placeholder="e.g. cueandbrew"
                        value={form.slug}
                        onChange={(e) =>
                          updateField(
                            'slug',
                            e.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9-]/g, '-')
                              .replace(/-+/g, '-')
                          )
                        }
                      />
                      <p className="mt-1 text-[11px] text-slate-500">
                        Permanent (cannot be changed once set) · Live URL:{' '}
                        <span className="font-mono font-semibold text-teal-600">
                          https://{form.slug || 'yourcafe'}.tabcore.tech
                        </span>
                      </p>
                    </>
                  )}
                </div>
                <Input
                  label="4-Digit Staff Cancel PIN"
                  maxLength={4}
                  pattern="\d{4}"
                  value={form.staffCancelPin}
                  onChange={(e) =>
                    updateField('staffCancelPin', e.target.value.replace(/\D/g, '').slice(0, 4))
                  }
                />
                <Input
                  label="Primary UPI ID"
                  value={form.upiId}
                  onChange={(e) => updateField('upiId', e.target.value)}
                />
                <Input
                  label="Backup UPI ID"
                  value={form.backupUpiId}
                  onChange={(e) => updateField('backupUpiId', e.target.value)}
                />
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    KDS Mode
                  </label>
                  <select
                    value={form.kdsMode}
                    onChange={(e) => updateField('kdsMode', e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                  >
                    <option value="VEG_NONVEG">Veg / Non-Veg Split</option>
                    <option value="SINGLE">Single Unified Queue</option>
                    <option value="CATEGORY_SPLIT">Category Split</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Theme &amp; Brand Color
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={form.themeMode}
                      onChange={(e) => updateField('themeMode', e.target.value)}
                      className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                    >
                      <option value="LIGHT">Light</option>
                      <option value="DARK">Dark</option>
                    </select>
                    <input
                      type="color"
                      value={form.primaryColor}
                      onChange={(e) => updateField('primaryColor', e.target.value)}
                      className="h-9 w-11 rounded border border-slate-300 dark:border-slate-700 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <Input
                label="Address"
                value={form.address}
                onChange={(e) => updateField('address', e.target.value)}
              />

              <div className="flex flex-wrap gap-5 pt-1">
                <ToggleSwitch
                  checked={form.gstEnabled}
                  onChange={(v) => updateField('gstEnabled', v)}
                  label="GST Enabled"
                />
                <ToggleSwitch
                  checked={form.taxInclusive}
                  disabled={!form.gstEnabled}
                  onChange={(v) => updateField('taxInclusive', v)}
                  label="Tax-Inclusive Pricing"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  Save Cafe Updates
                </Button>
              </div>
            </form>
          ) : tab === 'plan' ? (
            <form onSubmit={handleSubmit} className="max-h-[68vh] overflow-y-auto pr-1 space-y-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Subscription Plan &amp; Quota Caps
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Plan Name"
                    value={form.planName}
                    onChange={(e) => updateField('planName', e.target.value)}
                    placeholder="PRO / STARTER / ENTERPRISE"
                  />
                  <Input
                    label="Plan Expiry Date (Optional)"
                    type="date"
                    value={form.planExpiresAt}
                    onChange={(e) => updateField('planExpiresAt', e.target.value)}
                  />
                  <Input
                    label="Max Active Tables"
                    type="number"
                    min="1"
                    required
                    value={form.maxTables}
                    onChange={(e) => updateField('maxTables', e.target.value)}
                  />
                  <Input
                    label="Max Operational Users (excludes Owner)"
                    type="number"
                    min="1"
                    required
                    value={form.maxOperationalUsers}
                    onChange={(e) => updateField('maxOperationalUsers', e.target.value)}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Lowering caps keeps oldest records active and marks excess tables/staff as{' '}
                  <strong>Plan Locked</strong> without deleting data.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Feature Module Entitlements
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ToggleSwitch checked={form.enablePool} onChange={(v) => updateField('enablePool', v)} label="Pool Tables & Timers" />
                  <ToggleSwitch checked={form.enableWallet} onChange={(v) => updateField('enableWallet', v)} label="Prepaid Minute Wallet" />
                  <ToggleSwitch checked={form.enableInventory} onChange={(v) => updateField('enableInventory', v)} label="Raw Material Inventory" />
                  <ToggleSwitch checked={form.enableAttendance} onChange={(v) => updateField('enableAttendance', v)} label="Staff Attendance & Roster" />
                  <ToggleSwitch checked={form.enableExpenses} onChange={(v) => updateField('enableExpenses', v)} label="Cafe Expense Tracker" />
                  <ToggleSwitch checked={form.enableSuppliers} onChange={(v) => updateField('enableSuppliers', v)} label="Supplier Ledger" />
                  <ToggleSwitch checked={form.enableLoyalty} onChange={(v) => updateField('enableLoyalty', v)} label="Customer Loyalty & Offers" />
                  <ToggleSwitch checked={form.enableWhatsApp} onChange={(v) => updateField('enableWhatsApp', v)} label="WhatsApp / SMS Alerts" />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Customer QR Geofencing &amp; Staff Network Lock
                </h4>
                <ToggleSwitch
                  checked={form.requireQrGeofence}
                  onChange={(v) => updateField('requireQrGeofence', v)}
                  label="Require Customer QR GPS Geofence"
                />
                {form.requireQrGeofence && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Geofence Mode
                      </label>
                      <select
                        value={form.qrGeofenceMode}
                        onChange={(e) => updateField('qrGeofenceMode', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
                      >
                        <option value="SOFT_BYPASS">Soft Bypass (Waiter 2h Unlock)</option>
                        <option value="STRICT">Strict (GPS Radius Required)</option>
                      </select>
                    </div>
                    <Input
                      label="Allowed Radius (meters)"
                      type="number"
                      min="25"
                      value={form.geoRadiusMeters}
                      onChange={(e) => updateField('geoRadiusMeters', e.target.value)}
                    />
                    <Input
                      label="Cafe Latitude"
                      type="number"
                      step="any"
                      value={form.geoLat}
                      onChange={(e) => updateField('geoLat', e.target.value)}
                      placeholder="e.g. 19.0760"
                    />
                    <Input
                      label="Cafe Longitude"
                      type="number"
                      step="any"
                      value={form.geoLng}
                      onChange={(e) => updateField('geoLng', e.target.value)}
                      placeholder="e.g. 72.8777"
                    />
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <ToggleSwitch
                    checked={form.requireStaffIpCheck}
                    onChange={(v) => updateField('requireStaffIpCheck', v)}
                    label="Restrict Floor Staff to Cafe Public IP"
                  />
                  <Input
                    label="Allowed Public IPs / CIDRs (comma-separated, or *)"
                    value={form.allowedPublicIps}
                    onChange={(e) => updateField('allowedPublicIps', e.target.value)}
                    placeholder="203.0.113.10, 203.0.113.0/24"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <Button type="button" variant="ghost" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  Save Plan &amp; Entitlements
                </Button>
              </div>
            </form>
          ) : (
            <div className="max-h-[68vh] overflow-y-auto space-y-4 pr-1 text-xs">
              <div>
                <h4 className="font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Staff Roster
                </h4>
                {!details?.users?.length ? (
                  <p className="text-slate-400">No staff users found.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                    {details.users.map((u) => (
                      <div key={u.id} className="px-3 py-2 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold">{u.name}</span>{' '}
                          <span className="text-slate-400 font-mono">({u.phone})</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Badge tone="neutral">{u.role}</Badge>
                          {u.planLocked && <Badge tone="warning">Plan Locked</Badge>}
                          <Badge tone={u.isActive ? 'success' : 'danger'}>
                            {u.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Latest 25 Audit Events
                </h4>
                {!details?.recentLogs?.length ? (
                  <p className="text-slate-400">No recent audit logs.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
                    {details.recentLogs.map((l) => (
                      <div key={l.id} className="px-3 py-2 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="neutral">{l.action}</Badge>
                          <span className="text-[11px] text-slate-400">
                            {new Date(l.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Actor: {l.actorUser?.name || 'System'} · {l.entityType}:{l.entityId.slice(0, 8)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
