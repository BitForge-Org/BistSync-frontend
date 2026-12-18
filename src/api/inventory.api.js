import axiosClient from './axiosClient';

export const inventoryApi = {
  getInventory: () =>
    axiosClient.get('/inventory').then((res) => res.data),

  createInventoryItem: (payload) =>
    axiosClient.post('/inventory', payload).then((res) => res.data),

  updateInventoryItem: (id, payload) =>
    axiosClient.put(`/inventory/${id}`, payload).then((res) => res.data),

  adjustStock: (id, payload) =>
    axiosClient.post(`/inventory/${id}/adjust`, payload).then((res) => res.data),

  getTransactions: (params = {}) =>
    axiosClient.get('/inventory/transactions', { params }).then((res) => res.data),

  getInventoryTransactions: (params = {}) =>
    axiosClient.get('/inventory/transactions', { params }).then((res) => res.data),

  getMenuRecipe: (menuItemId) =>
    axiosClient.get(`/admin/menu/${menuItemId}/recipe`).then((res) => res.data),

  saveMenuRecipe: (menuItemId, ingredients) =>
    axiosClient
      .put(`/admin/menu/${menuItemId}/recipe`, { ingredients })
      .then((res) => res.data),
};
