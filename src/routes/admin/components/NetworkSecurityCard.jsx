import { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Wifi } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import { useTheme } from '../../../contexts/ThemeContext';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import Badge from '../../../components/ui/Badge';

export default function NetworkSecurityCard({ onUpdated }) {
  const { applyCafeTheme } = useTheme();
  const [detectedIp, setDetectedIp] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [allowedIps, setAllowedIps] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const fetchIpInfo = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getMyNetworkIp();
      setDetectedIp(data.ip || '');
      setEnabled(Boolean(data.requireStaffIpCheck));
      setAllowedIps(data.allowedPublicIps || '');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not detect current public IP');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIpInfo();
  }, []);

  const applyNetworkUpdate = async (payload, okMsg) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const updated = await adminApi.toggleNetworkSecurity(payload);
      setEnabled(Boolean(updated.requireStaffIpCheck));
      setAllowedIps(updated.allowedPublicIps || '');
      applyCafeTheme(updated);
      onUpdated?.(updated);
      setMessage(okMsg);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update network security settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Wifi className="h-4 w-4 text-brand" />
          <h3 className="text-base font-semibold">Staff Cafe Wi-Fi / Public IP Lock</h3>
        </div>
        <Badge tone={enabled ? 'success' : 'neutral'}>
          {enabled ? 'Active' : 'Inactive'}
        </Badge>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
          {message}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 text-xs">
        <div>
          <div className="text-slate-500">Current Detected Public IP</div>
          <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
            {loading ? 'Detecting...' : detectedIp || 'Unavailable'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={loading || saving}
            onClick={fetchIpInfo}
          >
            <RefreshCw className="h-3.5 w-3.5 mr-1" /> Refresh IP
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={loading || saving || !detectedIp}
            onClick={() =>
              applyNetworkUpdate(
                { useCurrentIp: true, requireStaffIpCheck: enabled },
                `Cafe whitelist updated to ${detectedIp}.`
              )
            }
          >
            <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Set Cafe IP to My Current IP
          </Button>
        </div>
      </div>

      <ToggleSwitch
        checked={enabled}
        disabled={saving || loading}
        onChange={(nextVal) =>
          applyNetworkUpdate(
            { requireStaffIpCheck: nextVal, allowedPublicIps: allowedIps },
            nextVal
              ? 'Staff Public IP lock is now ACTIVE.'
              : 'Staff Public IP lock disabled (floor staff can log in from any IP).'
          )
        }
        label="Restrict Manager, Waiter & Kitchen staff to allowed cafe public IPs"
      />

      <div className="flex flex-col sm:flex-row sm:items-end gap-2">
        <div className="flex-1">
          <Input
            label="Allowed Public IPs / CIDRs (comma-separated, or *)"
            value={allowedIps}
            onChange={(e) => setAllowedIps(e.target.value)}
            placeholder="203.0.113.10, 203.0.113.0/24"
          />
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={saving || loading}
          onClick={() =>
            applyNetworkUpdate(
              { allowedPublicIps: allowedIps, requireStaffIpCheck: enabled },
              'Allowed public IP list saved.'
            )
          }
        >
          Save IP List
        </Button>
      </div>

      <p className="text-[11px] text-slate-500">
        Cafe Owners and staff marked <strong>Allow Any Network</strong> always bypass this check so
        you are never locked out remotely if your ISP changes your router IP.
      </p>
    </div>
  );
}
