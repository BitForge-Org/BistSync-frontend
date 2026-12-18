import { useMemo, useState } from 'react';
import { Edit2, UserPlus } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import ToggleSwitch from '../../../components/ui/ToggleSwitch';
import SearchFilterBar from '../../../components/ui/SearchFilterBar';

const EMPTY_STAFF = {
  name: '',
  phone: '',
  password: '',
  role: 'WAITER',
  isActive: true,
  allowAnyNetwork: false,
  expectedShiftStart: '',
  expectedShiftEnd: '',
  requireClockInToOperate: false,
};

const ROLE_BADGE_TONE = {
  OWNER: 'brand',
  MANAGER: 'success',
  WAITER: 'info',
  KITCHEN: 'warning',
};

export default function StaffManager({ staff, userRole, onReload }) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_STAFF);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const canEditStaff = userRole === 'OWNER' || userRole === 'SUPER_ADMIN';

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_STAFF);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditing(member);
    setForm({
      name: member.name || '',
      phone: member.phone || '',
      password: '',
      role: ['MANAGER', 'WAITER', 'KITCHEN'].includes(member.role) ? member.role : 'WAITER',
      isActive: member.isActive !== false,
      allowAnyNetwork: Boolean(member.allowAnyNetwork),
      expectedShiftStart: member.expectedShiftStart || '',
      expectedShiftEnd: member.expectedShiftEnd || '',
      requireClockInToOperate: Boolean(member.requireClockInToOperate),
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editing) {
        const payload = {
          name: form.name.trim(),
          phone: form.phone.trim(),
          role: form.role,
          isActive: Boolean(form.isActive),
          allowAnyNetwork: Boolean(form.allowAnyNetwork),
          ...(form.password.trim() ? { password: form.password } : {}),
        };
        await adminApi.updateStaff(editing.id, payload);
      } else {
        await adminApi.createStaff({
          name: form.name.trim(),
          phone: form.phone.trim(),
          password: form.password,
          role: form.role,
          allowAnyNetwork: Boolean(form.allowAnyNetwork),
          expectedShiftStart: form.expectedShiftStart.trim() || null,
          expectedShiftEnd: form.expectedShiftEnd.trim() || null,
          requireClockInToOperate: Boolean(form.requireClockInToOperate),
        });
      }
      await onReload();
      setForm(EMPTY_STAFF);
      setModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save staff account');
    } finally {
      setSaving(false);
    }
  };

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((member) => {
      if (roleFilter !== 'ALL' && member.role !== roleFilter) return false;
      if (statusFilter === 'ACTIVE' && !member.isActive) return false;
      if (statusFilter === 'INACTIVE' && member.isActive) return false;
      if (q) {
        const hay = `${member.name} ${member.phone} ${member.role}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [staff, search, roleFilter, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Staff Accounts ({staff.length})</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Manage Manager, Waiter, and Kitchen display logins. Deactivating revokes sessions immediately.
          </p>
        </div>

        <Button onClick={openCreate}>
          <UserPlus className="h-4 w-4" />
          Add Staff Member
        </Button>
      </div>

      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        placeholder="Search staff by name or phone..."
        filters={[
          {
            label: 'Role',
            value: roleFilter,
            onChange: setRoleFilter,
            options: [
              { label: 'All Roles', value: 'ALL' },
              { label: 'Owner', value: 'OWNER' },
              { label: 'Manager', value: 'MANAGER' },
              { label: 'Waiter', value: 'WAITER' },
              { label: 'Kitchen', value: 'KITCHEN' },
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
          setRoleFilter('ALL');
          setStatusFilter('ALL');
        }}
      />

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {filteredStaff.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {staff.length === 0
              ? 'No staff accounts found.'
              : 'No staff members match your search/filter criteria.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs uppercase text-slate-500">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created</th>
                  {canEditStaff && <th className="py-3 px-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredStaff.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3 px-4 font-medium">{member.name}</td>
                    <td className="py-3 px-4 font-mono text-xs">{member.phone}</td>
                    <td className="py-3 px-4">
                      <Badge tone={ROLE_BADGE_TONE[member.role] || 'neutral'}>
                        {member.role}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={member.isActive ? 'success' : 'danger'}>
                          {member.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </Badge>
                        {member.planLocked && <Badge tone="warning">Plan Locked</Badge>}
                        {member.allowAnyNetwork && <Badge tone="info">Any Network</Badge>}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {new Date(member.createdAt).toLocaleDateString()}
                    </td>
                    {canEditStaff && (
                      <td className="py-3 px-4 text-right">
                        {member.role !== 'OWNER' ? (
                          <button
                            type="button"
                            onClick={() => openEdit(member)}
                            title="Edit staff account"
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">Owner</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Staff: ${editing.name}` : 'Create Staff Login'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 px-3 py-2 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          <Input
            label="Full Name *"
            required
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="Amit Sharma"
          />

          <Input
            label="Phone Number (Login ID) *"
            required
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            placeholder="8888888889"
          />

          <Input
            label={editing ? 'New Password (optional, leave blank to keep current)' : 'Password *'}
            type="password"
            required={!editing}
            minLength={6}
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            placeholder={editing ? 'Leave blank to keep existing password' : 'Min 6 characters'}
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              Role
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
            >
              <option value="MANAGER">Manager (Floor, Takeaway &amp; Operations)</option>
              <option value="WAITER">Waiter (POS &amp; Order Approvals)</option>
              <option value="KITCHEN">Kitchen Chef (KDS)</option>
            </select>
          </div>

          {editing && (
            <ToggleSwitch
              checked={form.isActive}
              onChange={(val) => setForm((p) => ({ ...p, isActive: val }))}
              label="Account active (turning off revokes active sessions)"
            />
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Shift Start (HH:mm)"
              placeholder="09:00"
              value={form.expectedShiftStart}
              onChange={(e) => setForm((p) => ({ ...p, expectedShiftStart: e.target.value }))}
            />
            <Input
              label="Shift End (HH:mm)"
              placeholder="18:00"
              value={form.expectedShiftEnd}
              onChange={(e) => setForm((p) => ({ ...p, expectedShiftEnd: e.target.value }))}
            />
          </div>

          <ToggleSwitch
            checked={form.requireClockInToOperate}
            onChange={(val) => setForm((p) => ({ ...p, requireClockInToOperate: val }))}
            label="Require Clock-In to Operate (blocks orders/KDS until clocked in)"
          />

          <ToggleSwitch
            checked={form.allowAnyNetwork}
            onChange={(val) => setForm((p) => ({ ...p, allowAnyNetwork: val }))}
            label="Allow Any Network (exempt from Cafe Public IP restriction)"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Save Changes' : 'Create Staff'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
