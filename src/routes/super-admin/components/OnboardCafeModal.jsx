import { useState } from 'react';
import Modal from '../../../components/ui/Modal';
import Input from '../../../components/ui/Input';
import Button from '../../../components/ui/Button';

const INITIAL_FORM = {
  name: '',
  address: '',
  contactPhone: '',
  contactEmail: '',
  upiId: '',
  backupUpiId: '',
  kdsMode: 'VEG_NONVEG',
  primaryColor: '#D97706',
  themeMode: 'LIGHT',
  ownerName: '',
  ownerPhone: '',
  ownerPassword: '',
};

export default function OnboardCafeModal({ isOpen, onClose, onSubmit }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleClose = () => {
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(form);
      setForm(INITIAL_FORM);
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to onboard cafe');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={isOpen} onClose={handleClose} title="Onboard New Cafe & Owner" maxWidth="max-w-2xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Cafe Name *"
            required
            value={form.name}
            onChange={(e) => updateField('name', e.target.value)}
            placeholder="Break & Brew Lounge"
          />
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
            placeholder="hello@breakandbrew.in"
          />
          <Input
            label="Primary UPI ID"
            value={form.upiId}
            onChange={(e) => updateField('upiId', e.target.value)}
            placeholder="cafe@upi"
          />
          <Input
            label="Backup UPI ID"
            value={form.backupUpiId}
            onChange={(e) => updateField('backupUpiId', e.target.value)}
            placeholder="backup@upi"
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
              <option value="CATEGORY_SPLIT">Category Split (Kitchen / Bar)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Theme Mode
            </label>
            <select
              value={form.themeMode}
              onChange={(e) => updateField('themeMode', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="LIGHT">Light</option>
              <option value="DARK">Dark</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Brand Accent Color
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.primaryColor}
                onChange={(e) => updateField('primaryColor', e.target.value)}
                className="h-9 w-12 rounded cursor-pointer border border-slate-300 dark:border-slate-700"
              />
              <span className="text-xs font-mono text-gray-500">{form.primaryColor}</span>
            </div>
          </div>
        </div>

        <Input
          label="Address"
          value={form.address}
          onChange={(e) => updateField('address', e.target.value)}
          placeholder="2nd Floor, FC Road, Pune"
        />

        <div className="pt-3 border-t border-gray-200 dark:border-gray-800">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
            Initial Owner Account
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Owner Name *"
              required
              value={form.ownerName}
              onChange={(e) => updateField('ownerName', e.target.value)}
              placeholder="Rohan Kulkarni"
            />
            <Input
              label="Owner Phone *"
              required
              value={form.ownerPhone}
              onChange={(e) => updateField('ownerPhone', e.target.value)}
              placeholder="9822001122"
            />
            <Input
              label="Temp Password *"
              type="password"
              required
              minLength={6}
              value={form.ownerPassword}
              onChange={(e) => updateField('ownerPassword', e.target.value)}
              placeholder="Min 6 chars"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create Cafe &amp; Owner
          </Button>
        </div>
      </form>
    </Modal>
  );
}
