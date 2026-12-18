import axiosClient from './axiosClient';

export const kdsApi = {
  getItems: () => axiosClient.get('/kds/items').then((res) => res.data),

  updateItemStatus: (itemId, status) =>
    axiosClient
      .patch(`/kds/items/${itemId}/status`, { status })
      .then((res) => res.data),
};

export const getKdsItemsApi = kdsApi.getItems;
export const updateKdsItemStatusApi = kdsApi.updateItemStatus;
