import axiosClient from './axiosClient';

export const superAdminApi = {
  getCafes: () => axiosClient.get('/super-admin/cafes').then((res) => res.data),

  getCafeById: (cafeId) =>
    axiosClient.get(`/super-admin/cafes/${cafeId}`).then((res) => res.data),

  createCafe: (payload) =>
    axiosClient.post('/super-admin/cafes', payload).then((res) => res.data),

  updateCafe: (cafeId, payload) =>
    axiosClient.put(`/super-admin/cafes/${cafeId}`, payload).then((res) => res.data),

  updateCafeStatus: (cafeId, { isActive, reason }) =>
    axiosClient
      .patch(`/super-admin/cafes/${cafeId}/status`, { isActive, reason })
      .then((res) => res.data),

  getAuditLogs: (params = {}) =>
    axiosClient.get('/super-admin/audit-logs', { params }).then((res) => res.data),

  getAddonCategories: () =>
    axiosClient.get('/super-admin/addon-categories').then((res) => res.data),

  createGlobalAddonCategory: (payload) =>
    axiosClient.post('/super-admin/addon-categories', payload).then((res) => res.data),

  getDemoRequests: () =>
    axiosClient.get('/super-admin/demo-requests').then((res) => res.data),

  updateDemoRequest: (id, payload) =>
    axiosClient.patch(`/super-admin/demo-requests/${id}`, payload).then((res) => res.data),
};

export const listCafesApi = superAdminApi.getCafes;
export const onboardCafeApi = superAdminApi.createCafe;
export const toggleCafeStatusApi = superAdminApi.updateCafeStatus;
export const listAuditLogsApi = superAdminApi.getAuditLogs;
