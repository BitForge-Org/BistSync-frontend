import { useEffect, useState } from 'react';
import { Clock, Search, Wallet, AlertCircle } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import CustomerPhoneTypeahead from '../../../components/ui/CustomerPhoneTypeahead';
import Badge from '../../../components/ui/Badge';
import { poolApi } from '../../../api/pool.api';
import { useAuth } from '../../../contexts/AuthContext';

export default function StartPoolModal({ open, table, onClose, onStarted }) {
  const { cafe } = useAuth();
  const walletEnabled = cafe?.enableWallet !== false;
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [billingMode, setBillingMode] = useState('PREPAID');
  const [allocatedMins, setAllocatedMins] = useState('60');
  const [customerWallet, setCustomerWallet] = useState(null);
  const [lookupStatus, setLookupStatus] = useState('idle'); // idle | loading | found | not_found | error
  const [lookupMessage, setLookupMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const lookupByPhone = async (targetPhone) => {
    const clean = String(targetPhone || '').trim();
    if (clean.length < 8) {
      setCustomerWallet(null);
      setLookupStatus('idle');
      setLookupMessage('');
      return;
    }

    setLookupStatus('loading');
    setLookupMessage('');
    try {
      const data = await poolApi.getCustomerWalletByPhone(clean);
      setCustomerWallet(data);
      if (data?.name && !name.trim()) {
        setName(data.name);
      }
      setLookupStatus('found');
    } catch (err) {
      setCustomerWallet(null);
      if (err.response?.status === 404) {
        setLookupStatus('not_found');
        setLookupMessage('New player — 0 wallet mins (use Postpaid or recharge first)');
      } else {
        setLookupStatus('error');
        setLookupMessage(
          err.response?.data?.error || err.response?.data?.message || 'Failed to look up wallet'
        );
      }
    }
  };

  useEffect(() => {
    if (!open || !table) return;
    const primary = table.openSession?.primaryCustomer;
    const initialPhone = primary?.phone || '';
    const initialName = primary?.name || '';
    setPhone(initialPhone);
    setName(initialName);
    setError('');
    setBillingMode(walletEnabled ? 'PREPAID' : 'POSTPAID');
    setAllocatedMins('60');

    if (primary && typeof primary.poolWalletMinutes === 'number') {
      setCustomerWallet(primary);
      setLookupStatus('found');
      setLookupMessage('');
      if (!walletEnabled || primary.poolWalletMinutes < 15) {
        setBillingMode('POSTPAID');
      } else if (primary.poolWalletMinutes < 60) {
        setAllocatedMins(String(primary.poolWalletMinutes));
      }
    } else if (initialPhone.length >= 8) {
      lookupByPhone(initialPhone);
    } else {
      setCustomerWallet(null);
      setLookupStatus('idle');
      setLookupMessage('');
    }
  }, [open, table?.id, walletEnabled]);

  if (!open || !table) return null;

  const walletMins = Number(customerWallet?.poolWalletMinutes || 0);
  const hourlyRate = Number(table.hourlyRate || 0);
  const minsNumber = Number(allocatedMins || 0);
  const insufficientWallet =
    billingMode === 'PREPAID' && (!Number.isInteger(minsNumber) || minsNumber < 15 || walletMins < minsNumber);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.trim();
    if (!table.openSession?.id && cleanPhone.length < 8) {
      setError('Enter a valid customer phone number (8-15 digits)');
      return;
    }
    if (billingMode === 'PREPAID') {
      if (!Number.isInteger(minsNumber) || minsNumber < 15) {
        setError('Allocated prepaid minutes must be an integer >= 15');
        return;
      }
      if (walletMins < minsNumber) {
        setError(`Insufficient wallet balance (${walletMins} mins available). Recharge or switch to Postpaid.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        tableId: table.id,
        sessionId: table.openSession?.id || undefined,
        customerId: customerWallet?.id || table.openSession?.primaryCustomer?.id || undefined,
        customerPhone: cleanPhone || undefined,
        customerName: name.trim() || undefined,
        billingMode,
        ...(billingMode === 'PREPAID' ? { allocatedMins: minsNumber } : {}),
      };
      const result = await poolApi.startPoolTimer(payload);
      onStarted?.(result);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.error || err.response?.data?.message || 'Could not start pool table timer'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Start Pool Timer — ${table.tableCode}`}
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm">
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              {table.tableCode} · {table.zone || 'Main Floor'}
            </p>
            <p className="text-xs text-slate-500">
              {table.openSession
                ? `Active Session (${table.openSession.primaryCustomer?.name || 'Guest'})`
                : 'Empty table — starting timer opens a session'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {customerWallet && (
              <Badge tone={walletMins >= 15 ? 'success' : 'warning'}>
                <Wallet className="w-3 h-3 mr-1" /> Wallet: {walletMins} mins
              </Badge>
            )}
            <Badge tone="success">₹{hourlyRate}/hr</Badge>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <CustomerPhoneTypeahead
              label="Player Phone"
              phoneValue={phone}
              onPhoneChange={setPhone}
              onSelectCustomer={(cust) => {
                setName(cust.name || '');
                setCustomerWallet(cust);
                setLookupStatus('found');
                setLookupMessage('');
                if (walletEnabled && typeof cust.poolWalletMinutes === 'number') {
                  if (cust.poolWalletMinutes >= 15) {
                    setBillingMode('PREPAID');
                    setAllocatedMins(String(Math.min(60, cust.poolWalletMinutes)));
                  } else {
                    setBillingMode('POSTPAID');
                  }
                }
              }}
              placeholder="e.g. 9555555555"
            />
            <button
              type="button"
              onClick={() => lookupByPhone(phone)}
              disabled={phone.trim().length < 8 || lookupStatus === 'loading'}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline disabled:opacity-50"
            >
              <Search className="w-3 h-3" />
              {lookupStatus === 'loading' ? 'Checking wallet...' : 'Check Wallet Balance'}
            </button>
          </div>

          <Input
            label="Player Name (optional)"
            placeholder="e.g. Rohan"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {walletEnabled ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between bg-white dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Prepaid Pool Wallet
                </p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {customerWallet
                    ? `${customerWallet.name} — ${walletMins} mins`
                    : lookupStatus === 'not_found'
                      ? '0 mins (New player)'
                      : 'Lookup phone to check balance'}
                </p>
                {lookupMessage && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400">{lookupMessage}</p>
                )}
              </div>
            </div>
            {customerWallet && (
              <Badge tone={walletMins >= 15 ? 'success' : 'warning'}>{walletMins}m</Badge>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 dark:border-sky-900/50 dark:bg-sky-950/25 px-3 py-2 text-xs text-sky-800 dark:text-sky-300">
            Prepaid Wallet module is disabled for this cafe. Pool timers run in{' '}
            <strong>Postpaid (Pay at Desk)</strong> mode.
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Billing Mode
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!walletEnabled}
              onClick={() => walletEnabled && setBillingMode('PREPAID')}
              className={`rounded-xl border p-3 text-left transition disabled:opacity-45 disabled:cursor-not-allowed ${
                billingMode === 'PREPAID'
                  ? 'border-brand bg-brand/5 ring-2 ring-brand/20'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Prepaid Wallet</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {walletEnabled ? 'Deducts minutes upfront' : 'Disabled on current plan'}
              </p>
            </button>
            <button
              type="button"
              onClick={() => setBillingMode('POSTPAID')}
              className={`rounded-xl border p-3 text-left transition ${
                billingMode === 'POSTPAID'
                  ? 'border-brand bg-brand/5 ring-2 ring-brand/20'
                  : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Postpaid Stopwatch</p>
              <p className="text-xs text-slate-500 mt-0.5">Pay ₹{hourlyRate}/hr at stop</p>
            </button>
          </div>
        </div>

        {billingMode === 'PREPAID' && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Allocate Minutes (min 15)
              </span>
              <div className="flex gap-1.5">
                {[30, 60, 120].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={walletMins < preset}
                    onClick={() => setAllocatedMins(String(preset))}
                    className="rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    {preset}m
                  </button>
                ))}
                {walletMins >= 15 && (
                  <button
                    type="button"
                    onClick={() => setAllocatedMins(String(walletMins))}
                    className="rounded-md border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    Max ({walletMins}m)
                  </button>
                )}
              </div>
            </div>
            <Input
              type="number"
              min={15}
              step={1}
              value={allocatedMins}
              onChange={(e) => setAllocatedMins(e.target.value)}
            />
            {insufficientWallet && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Available balance is {walletMins} mins. Top up wallet or switch to Postpaid.
              </p>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={insufficientWallet}
          >
            <Clock className="w-4 h-4 mr-1.5" />
            Start Pool Timer
          </Button>
        </div>
      </form>
    </Modal>
  );
}
