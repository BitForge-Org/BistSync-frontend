import { Store, FileText, Tag, PhoneCall } from 'lucide-react';
import AppShellLayout from '../../components/layout/AppShellLayout';

const SUB_NAV = [
  { id: 'cafes', label: 'Registered Cafes', icon: Store },
  { id: 'demo-requests', label: 'Demo Requests', icon: PhoneCall },
  { id: 'addon-categories', label: 'Global Add-on Categories', icon: Tag },
  { id: 'audit', label: 'Audit Logs', icon: FileText },
];

export default function SuperAdminLayout({ activeTab, onTabChange, children }) {
  return (
    <AppShellLayout
      title="Platform Super Admin"
      subtitle="Multi-Tenant Cafe & Pool POS Control"
      subNavItems={SUB_NAV}
      activeSubNav={activeTab}
      onSelectSubNav={onTabChange}
    >
      {children}
    </AppShellLayout>
  );
}
