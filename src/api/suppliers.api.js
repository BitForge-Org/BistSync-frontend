import axiosClient from './axiosClient';

export const suppliersApi = {
  list: () =>
    axiosClient.get('/suppliers').then((res) => res.data),

  create: (payload) =>
    axiosClient.post('/suppliers', payload).then((res) => res.data),

  update: (id, payload) =>
    axiosClient.put(`/suppliers/${id}`, payload).then((res) => res.data),

  getLedger: (id) =>
    axiosClient.get(`/suppliers/${id}/ledger`).then((res) => res.data),

  recordPurchase: (id, payload) =>
    axiosClient.post(`/suppliers/${id}/purchases`, payload).then((res) => res.data),

  recordPayment: (id, payload) =>
    axiosClient.post(`/suppliers/${id}/payments`, payload).then((res) => res.data),
};
