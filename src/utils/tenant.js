export function getTenantContext() {
  if (typeof window === 'undefined') {
    return { mode: 'LOCAL_HUB', slug: null };
  }

  const params = new URLSearchParams(window.location.search);
  const overrideSlug = params.get('tenant');
  if (overrideSlug) {
    return { mode: 'CUSTOMER_MENU', slug: overrideSlug.trim().toLowerCase() };
  }

  const host = window.location.hostname.toLowerCase();

  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.')
  ) {
    return { mode: 'LOCAL_HUB', slug: null };
  }

  if (host === 'tabcore.tech' || host === 'www.tabcore.tech') {
    return { mode: 'MARKETING', slug: null };
  }

  if (host === 'super-admin.tabcore.tech' || host === 'superadmin.tabcore.tech') {
    return { mode: 'SUPER_ADMIN', slug: null };
  }
  if (host === 'owner.tabcore.tech') return { mode: 'OWNER', slug: null };
  if (host === 'manager.tabcore.tech') return { mode: 'MANAGER', slug: null };
  if (host === 'waiter.tabcore.tech') return { mode: 'WAITER', slug: null };
  if (host === 'kitchen.tabcore.tech') return { mode: 'KITCHEN', slug: null };

  if (host.endsWith('.tabcore.tech')) {
    const slug = host.replace('.tabcore.tech', '').split('.')[0];
    if (slug) return { mode: 'CUSTOMER_MENU', slug };
  }

  return { mode: 'LOCAL_HUB', slug: null };
}
