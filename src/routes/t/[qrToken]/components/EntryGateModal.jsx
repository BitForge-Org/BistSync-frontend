import { useState } from 'react';
import { Users, Utensils } from 'lucide-react';
import Input from '../../../../components/ui/Input';
import Button from '../../../../components/ui/Button';

export default function EntryGateModal({ cafe, table, activeSession, onSuccess }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const starterName = activeSession?.primaryCustomer?.name;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSuccess({ name: name.trim(), phone: phone.trim() });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not start table session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand/15 text-brand flex items-center justify-center shrink-0">
            {activeSession ? <Users className="w-6 h-6" /> : <Utensils className="w-6 h-6" />}
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand">
              {cafe.name} · Table {table.tableCode}
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
              {activeSession
                ? `Join Table ${table.tableCode}'s active session${
                    starterName ? ` (started by ${starterName})` : ''
                  }`
                : `Welcome to Table ${table.tableCode}`}
            </h2>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          {activeSession
            ? 'Enter your name and phone number to add your items to the shared table bill.'
            : 'Enter your name and phone number to open your table menu and place orders.'}
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <Input
            label="Your Name *"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Rahul"
          />
          <Input
            label="Mobile Number *"
            type="tel"
            required
            pattern="[0-9]{8,15}"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
          />
          <Button type="submit" className="w-full py-3 text-sm font-semibold" loading={submitting}>
            {activeSession ? 'Join Table & Browse Menu' : 'Start Ordering'}
          </Button>
        </form>
      </div>
    </div>
  );
}
