import axiosClient from './axiosClient';

export const shiftsApi = {
  getCurrentShift: () =>
    axiosClient.get('/shifts/current').then((res) => res.data),

  openShift: (openingFloat) =>
    axiosClient.post('/shifts/open', { openingFloat: Number(openingFloat || 0) }).then((res) => res.data),

  addPettyCash: (shiftId, { amount, reason }) =>
    axiosClient
      .post(`/shifts/${shiftId}/petty-cash`, { amount: Number(amount), reason })
      .then((res) => res.data),

  closeShift: (shiftId, { actualCountedCash, closingNotes = '' }) =>
    axiosClient
      .post(`/shifts/${shiftId}/close`, {
        actualCountedCash: Number(actualCountedCash),
        closingNotes,
      })
      .then((res) => res.data),

  getOwnerRedFlags: () =>
    axiosClient.get('/admin/red-flags').then((res) => res.data),
};
