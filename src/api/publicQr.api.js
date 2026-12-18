import axiosClient from './axiosClient';

export const publicQrApi = {
  getTableContext: (qrToken, coords = null) =>
    axiosClient
      .get(`/public/t/${qrToken}`, {
        ...(coords && coords.lat !== undefined && coords.lng !== undefined
          ? { params: { lat: coords.lat, lng: coords.lng } }
          : {}),
      })
      .then((res) => res.data),

  startOrJoinSession: (qrToken, { name, phone, lat, lng }) =>
    axiosClient
      .post(`/public/t/${qrToken}/session`, {
        name,
        phone,
        ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
      })
      .then((res) => res.data),

  placeOrder: ({ sessionId, orderedByCustomerId, items }) =>
    axiosClient
      .post('/orders', { sessionId, orderedByCustomerId, items })
      .then((res) => res.data),

  getSession: (sessionId) =>
    axiosClient.get(`/sessions/${sessionId}`).then((res) => res.data),
};

export const getPublicTableApi = publicQrApi.getTableContext;
export const joinTableSessionApi = publicQrApi.startOrJoinSession;
