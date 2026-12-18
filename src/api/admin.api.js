import axiosClient from './axiosClient';

export const adminApi = {
  // Cafe Settings & Asset Upload
  getCafe: () => axiosClient.get('/admin/cafe').then((res) => res.data),
  updateCafe: (payload) => axiosClient.put('/admin/cafe', payload).then((res) => res.data),
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return axiosClient
      .post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },

  // Shared Cafe Add-on Library
  getAddons: () => axiosClient.get('/admin/addons').then((res) => res.data),
  createAddon: (payload) => axiosClient.post('/admin/addons', payload).then((res) => res.data),
  updateAddon: (addonId, payload) =>
    axiosClient.put(`/admin/addons/${addonId}`, payload).then((res) => res.data),
  toggleAddon: (addonId, isAvailable) =>
    axiosClient
      .patch(`/admin/addons/${addonId}/toggle`, { isAvailable })
      .then((res) => res.data),

  // Menu Items & Variants
  getMenu: () => axiosClient.get('/admin/menu').then((res) => res.data),
  createMenu: (payload) => axiosClient.post('/admin/menu', payload).then((res) => res.data),
  updateMenu: (id, payload) => axiosClient.put(`/admin/menu/${id}`, payload).then((res) => res.data),
  toggleMenu: (id, isAvailable) =>
    axiosClient.patch(`/admin/menu/${id}/toggle`, { isAvailable }).then((res) => res.data),
  toggleVariant: (variantId, isAvailable) =>
    axiosClient
      .patch(`/admin/menu/variants/${variantId}/toggle`, { isAvailable })
      .then((res) => res.data),

  // Tables & QR
  getTables: () => axiosClient.get('/admin/tables').then((res) => res.data),
  createTable: (payload) => axiosClient.post('/admin/tables', payload).then((res) => res.data),
  updateTable: (id, payload) =>
    axiosClient.put(`/admin/tables/${id}`, payload).then((res) => res.data),
  regenerateQr: (id) =>
    axiosClient.post(`/admin/tables/${id}/regenerate-qr`).then((res) => res.data),

  // Staff Accounts
  getStaff: () => axiosClient.get('/auth/staff').then((res) => res.data),
  createStaff: (payload) => axiosClient.post('/auth/staff', payload).then((res) => res.data),
  updateStaff: (id, payload) => axiosClient.put(`/auth/staff/${id}`, payload).then((res) => res.data),
  getStaffActivity: () => axiosClient.get('/admin/staff-activity').then((res) => res.data),
  getDashboard: () => axiosClient.get('/admin/dashboard').then((res) => res.data),

  // Network & IP Security
  getMyNetworkIp: () => axiosClient.get('/admin/network/my-ip').then((res) => res.data),
  toggleNetworkSecurity: (payload) =>
    axiosClient.patch('/admin/network/toggle', payload).then((res) => res.data),

  // Cafe Zones
  getZones: () => axiosClient.get('/admin/zones').then((res) => res.data),
  createZone: (payload) => axiosClient.post('/admin/zones', payload).then((res) => res.data),
  updateZone: (id, payload) => axiosClient.put(`/admin/zones/${id}`, payload).then((res) => res.data),

  // Dynamic Add-on Categories
  getAddonCategories: () =>
    axiosClient.get('/admin/addon-categories').then((res) => res.data),
  createAddonCategory: (payload) =>
    axiosClient.post('/admin/addon-categories', payload).then((res) => res.data),
  updateAddonCategory: (id, payload) =>
    axiosClient.put(`/admin/addon-categories/${id}`, payload).then((res) => res.data),
};

export const getCafeSettingsApi = adminApi.getCafe;
export const updateCafeSettingsApi = adminApi.updateCafe;
export const uploadImageApi = (formData) =>
  axiosClient
    .post('/admin/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
    .then((r) => r.data);
export const listAddonsApi = adminApi.getAddons;
export const createAddonApi = adminApi.createAddon;
export const updateAddonApi = adminApi.updateAddon;
export const toggleAddonApi = adminApi.toggleAddon;
export const listMenuApi = adminApi.getMenu;
export const createMenuApi = adminApi.createMenu;
export const updateMenuApi = adminApi.updateMenu;
export const toggleMenuApi = adminApi.toggleMenu;
export const toggleVariantApi = adminApi.toggleVariant;
export const listTablesApi = adminApi.getTables;
export const createTableApi = adminApi.createTable;
export const updateTableApi = adminApi.updateTable;
export const regenerateTableQrApi = adminApi.regenerateQr;
