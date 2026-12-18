import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Palette, Printer, Receipt, ShieldAlert, Store } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import { useTheme } from '../../../contexts/ThemeContext';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import ImageUploader from './ImageUploader';
import NetworkSecurityCard from './NetworkSecurityCard';

export default function CafeSettingsForm({ cafe, onCafeUpdated }) {
  const { applyCafeTheme } = useTheme();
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
    gstin: '',
    printerPaperWidth: 'THERMAL_80MM',
    printerHeaderText: '',
    printerFooterText: '',
    autoPrintOnClose: false,
    requireQrGeofence: false,
    qrGeofenceMode: 'SOFT_BYPASS',
    geoLat: '',
    geoLng: '',
    geoRadiusMeters: '150',
  });
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!cafe) return;
    setForm({
      name: cafe.name || '',
      address: cafe.address || '',
      contactPhone: cafe.contactPhone || '',
      contactEmail: cafe.contactEmail || '',
      upiId: cafe.upiId || '',
      backupUpiId: cafe.backupUpiId || '',
      gstEnabled: Boolean(cafe.gstEnabled),
      taxInclusive: Boolean(cafe.taxInclusive),
      kdsMode: cafe.kdsMode || 'VEG_NONVEG',
      staffCancelPin: cafe.staffCancelPin || '1234',
      logoUrl: cafe.logoUrl || '',
      primaryColor: cafe.primaryColor || '#D97706',
      themeMode: cafe.themeMode || 'LIGHT',
      gstin: cafe.gstin || '',
      printerPaperWidth: cafe.printerPaperWidth || 'THERMAL_80MM',
      printerHeaderText: cafe.printerHeaderText || '',
      printerFooterText: cafe.printerFooterText || '',
      autoPrintOnClose: Boolean(cafe.autoPrintOnClose),
      requireQrGeofence: Boolean(cafe.requireQrGeofence),
      qrGeofenceMode: cafe.qrGeofenceMode || 'SOFT_BYPASS',
      geoLat: cafe.geoLat !== null && cafe.geoLat !== undefined ? String(cafe.geoLat) : '',
      geoLng: cafe.geoLng !== null && cafe.geoLng !== undefined ? String(cafe.geoLng) : '',
      geoRadiusMeters: String(cafe.geoRadiusMeters ?? 150),
    });
  }, [cafe]);

  const updateField = (key, val) => {
    setSavedMsg('');
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      const updated = await adminApi.updateCafe({
        ...form,
        geoLat: form.geoLat !== '' ? Number(form.geoLat) : null,
        geoLng: form.geoLng !== '' ? Number(form.geoLng) : null,
        geoRadiusMeters: Number(form.geoRadiusMeters) || 150,
      });
      applyCafeTheme(updated);
      onCafeUpdated(updated);
      setSavedMsg('Cafe settings and branding applied across active sessions.');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update cafe settings');
    } finally {
      setSaving(false);
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          geoLat: pos.coords.latitude.toFixed(6),
          geoLng: pos.coords.longitude.toFixed(6),
        }));
        setLocating(false);
      },
      (geoErr) => {
        setError(geoErr.message || 'Unable to fetch current GPS location');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-6">
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cafe Identity & Contact */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Store className="h-4 w-4 text-brand" />
            <h2 className="text-base font-semibold">Cafe Profile &amp; Contact</h2>
          </div>

          <Input
            label="Cafe Name *"
            required
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="Cue & Brew Cafe"
          />

          <Input
            label="Address"
            value={form.address}
            onChange={(e) => updateField('address', e.target.value)}
            placeholder="2nd Floor, MG Road, Pune"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Contact Phone"
              value={form.contactPhone}
              onChange={(e) => updateField('contactPhone', e.target.value)}
              placeholder="9876543210"
            />
            <Input
              label="Contact Email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => updateField('contactEmail', e.target.value)}
              placeholder="hello@cafe.in"
            />
          </div>

          <ImageUploader
            label="Cafe Logo"
            value={form.logoUrl}
            onChange={(url) => updateField('logoUrl', url)}
          />
        </section>

        {/* Branding & Live Theme Preview */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Palette className="h-4 w-4 text-brand" />
            <h2 className="text-base font-semibold">Theme &amp; Live Branding</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Primary Brand Color
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={/^#[0-9A-Fa-f]{6}$/.test(form.primaryColor) ? form.primaryColor : '#D97706'}
                  onChange={(e) => updateField('primaryColor', e.target.value)}
                  className="h-10 w-14 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer"
                />
                <input
                  type="text"
                  value={form.primaryColor}
                  onChange={(e) => updateField('primaryColor', e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Default Theme Mode
              </label>
              <select
                value={form.themeMode}
                onChange={(e) => updateField('themeMode', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="LIGHT">Light Mode</option>
                <option value="DARK">Dark Mode</option>
              </select>
            </div>
          </div>

          {/* Live preview card */}
          <div
            className={`rounded-xl border p-4 transition ${
              form.themeMode === 'DARK'
                ? 'bg-slate-950 border-slate-800 text-slate-100'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            <p className="text-xs uppercase tracking-wider opacity-60 mb-2">
              Live Customer QR Theme Preview
            </p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm">{form.name || 'Your Cafe Name'}</div>
                <div className="text-xs opacity-70">{form.themeMode} · {form.primaryColor}</div>
              </div>
              <span
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white"
                style={{ backgroundColor: form.primaryColor }}
              >
                Place Order
              </span>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                applyCafeTheme({
                  name: form.name,
                  logoUrl: form.logoUrl,
                  primaryColor: form.primaryColor,
                  themeMode: form.themeMode,
                })
              }
            >
              Preview Locally
            </Button>
          </div>
        </section>

        {/* UPI & GST Billing Settings */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Receipt className="h-4 w-4 text-brand" />
            <h2 className="text-base font-semibold">UPI Payments &amp; Item-Level GST</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Primary UPI ID"
              value={form.upiId}
              onChange={(e) => updateField('upiId', e.target.value)}
              placeholder="cafe@okaxis"
            />
            <Input
              label="Backup UPI ID"
              value={form.backupUpiId}
              onChange={(e) => updateField('backupUpiId', e.target.value)}
              placeholder="backup@ybl"
            />
          </div>

          <div className="space-y-3 pt-2">
            <ToggleSwitch
              checked={form.gstEnabled}
              onChange={(val) => updateField('gstEnabled', val)}
              label="Enable Item-Level GST (CGST + SGST 50/50 split on bills)"
            />
            <ToggleSwitch
              checked={form.taxInclusive}
              disabled={!form.gstEnabled}
              onChange={(val) => updateField('taxInclusive', val)}
              label="Prices are Tax-Inclusive (extract GST instead of adding on top)"
            />
          </div>
        </section>

        {/* Kitchen Routing & Security PIN */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <ShieldAlert className="h-4 w-4 text-brand" />
            <h2 className="text-base font-semibold">Kitchen Routing &amp; Cancellation PIN</h2>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Kitchen Display (KDS) Split Mode
            </label>
            <select
              value={form.kdsMode}
              onChange={(e) => updateField('kdsMode', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="VEG_NONVEG">Veg / Non-Veg Columns</option>
              <option value="SINGLE">Single Unified Queue</option>
              <option value="CATEGORY_SPLIT">Category Split (Kitchen / Bar / Snacks)</option>
            </select>
          </div>

          <Input
            label="4-Digit Staff Cancellation PIN *"
            required
            maxLength={4}
            pattern="\d{4}"
            value={form.staffCancelPin}
            onChange={(e) => updateField('staffCancelPin', e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="1234"
          />
          <p className="text-xs text-slate-500">
            Required by waiters whenever cancelling an accepted order or individual kitchen item.
          </p>
        </section>

        {/* Receipt Printer & Invoice Settings */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <Printer className="h-4 w-4 text-brand" />
            <h2 className="text-base font-semibold">Receipt Printer &amp; Tax Invoice Settings</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="GSTIN (Optional — printed on invoices)"
              value={form.gstin}
              onChange={(e) => updateField('gstin', e.target.value.toUpperCase())}
              placeholder="27ABCDE1234F1Z5"
            />
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Receipt Paper Width
              </label>
              <select
                value={form.printerPaperWidth}
                onChange={(e) => updateField('printerPaperWidth', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
              >
                <option value="THERMAL_58MM">58mm Thermal Receipt</option>
                <option value="THERMAL_80MM">80mm Thermal Receipt</option>
                <option value="A4">A4 Invoice</option>
              </select>
            </div>
            <Input
              label="Receipt Header Greeting (Optional)"
              value={form.printerHeaderText}
              onChange={(e) => updateField('printerHeaderText', e.target.value)}
              placeholder="Fresh Brews &amp; Snooker!"
            />
            <Input
              label="Receipt Footer Note (Optional)"
              value={form.printerFooterText}
              onChange={(e) => updateField('printerFooterText', e.target.value)}
              placeholder="WiFi: CueBrew / Thank you!"
            />
          </div>

          <ToggleSwitch
            checked={form.autoPrintOnClose}
            onChange={(val) => updateField('autoPrintOnClose', val)}
            label="Auto-open Bill Print Dialog immediately after closing &amp; settling a table"
          />
        </section>

        {/* Customer QR GPS Geofencing */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-brand" />
              <h2 className="text-base font-semibold">Customer QR Geofencing (Prevent Remote Orders)</h2>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              loading={locating}
              onClick={handleUseCurrentGps}
            >
              <MapPin className="w-3.5 h-3.5 mr-1" /> Set GPS to My Current Location
            </Button>
          </div>

          <ToggleSwitch
            checked={form.requireQrGeofence}
            onChange={(val) => updateField('requireQrGeofence', val)}
            label="Require customers scanning table QRs to be within cafe GPS radius"
          />

          {form.requireQrGeofence && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Enforcement Mode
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
                label="Radius (meters)"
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
                placeholder="19.0760"
              />
              <Input
                label="Cafe Longitude"
                type="number"
                step="any"
                value={form.geoLng}
                onChange={(e) => updateField('geoLng', e.target.value)}
                placeholder="72.8777"
              />
            </div>
          )}
        </section>
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="lg" loading={saving}>
          Save Cafe &amp; Theme Settings
        </Button>
      </div>
    </form>

    <NetworkSecurityCard onUpdated={onCafeUpdated} />
    </div>
  );
}
