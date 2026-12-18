import axiosClient from './axiosClient';

export const ordersApi = {
  getWaiterDashboard: () =>
    axiosClient.get('/waiter/orders').then((res) => res.data),

  placeWalkInOrder: ({ sessionId, items }) =>
    axiosClient
      .post('/orders', { sessionId, items, autoAccept: true })
      .then((res) => res.data),

  placeDirectTableOrder: ({ tableId, customerName, customerPhone, items }) =>
    axiosClient
      .post('/orders', {
        tableId,
        ...(customerName?.trim() && { customerName: customerName.trim() }),
        ...(customerPhone?.trim() && { customerPhone: customerPhone.trim() }),
        items,
        autoAccept: true,
      })
      .then((res) => res.data),

  acceptOrder: (orderId) =>
    axiosClient.patch(`/orders/${orderId}/accept`).then((res) => res.data),

  rejectOrder: (orderId, cancelReason) =>
    axiosClient
      .patch(`/orders/${orderId}/reject`, { cancelReason })
      .then((res) => res.data),

  markItemServed: (itemId) =>
    axiosClient.patch(`/order-items/${itemId}/serve`).then((res) => res.data),

  cancelOrderWithPin: (orderId, { pin, cancelReason }) =>
    axiosClient
      .patch(`/orders/${orderId}/cancel`, { pin, cancelReason })
      .then((res) => res.data),

  cancelItemWithPin: (itemId, { pin, cancelReason }) =>
    axiosClient
      .patch(`/order-items/${itemId}/cancel`, { pin, cancelReason })
      .then((res) => res.data),

  mergeTables: ({ primaryTableId, sourceTableIds }) =>
    axiosClient
      .post('/tables/merge', { primaryTableId, sourceTableIds })
      .then((res) => res.data),

  splitTable: ({ primaryTableId, targetTableId, moveOrderItemIds = [] }) =>
    axiosClient
      .post('/tables/split', { primaryTableId, targetTableId, moveOrderItemIds })
      .then((res) => res.data),

  createTakeawayOrder: ({ customerName, customerPhone, items }) =>
    axiosClient
      .post('/orders/takeaway', { customerName, customerPhone, items })
      .then((res) => res.data),

  editOrderItems: (orderId, { addItems = [], updateItems = [], pin, reason } = {}) =>
    axiosClient
      .patch(`/orders/${orderId}/items`, {
        addItems,
        updateItems,
        ...(pin ? { pin } : {}),
        ...(reason ? { reason } : {}),
      })
      .then((res) => res.data),

  transferTable: ({ fromTableId, toTableId }) =>
    axiosClient
      .post('/tables/transfer', { fromTableId, toTableId })
      .then((res) => res.data),

  unlockTableGeofence: (tableId) =>
    axiosClient
      .post(`/tables/${tableId}/geofence-unlock`)
      .then((res) => res.data),

  closeSession: (sessionId, { method = 'CASH', discountType, discountValue, discountReason, redeemLoyaltyPoints, idempotencyKey } = {}) =>
    axiosClient
      .post(
        `/sessions/${sessionId}/close`,
        {
          method,
          ...(discountType ? { discountType } : {}),
          ...(discountValue ? { discountValue: Number(discountValue) } : {}),
          ...(discountReason ? { discountReason } : {}),
          ...(redeemLoyaltyPoints ? { redeemLoyaltyPoints: Number(redeemLoyaltyPoints) } : {}),
        },
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
      )
      .then((res) => res.data),

  refundSession: (sessionId, { amount, reason, pin }) =>
    axiosClient
      .post(`/sessions/${sessionId}/refund`, { amount: Number(amount), reason, pin })
      .then((res) => res.data),

  getWhatsAppReceipt: (sessionId) =>
    axiosClient.get(`/sessions/${sessionId}/whatsapp-receipt`).then((res) => res.data),

  getSessionReceipt: (sessionId) =>
    axiosClient.get(`/sessions/${sessionId}/receipt`).then((res) => res.data),
};

export const placeOrderApi = (payload) =>
  axiosClient.post('/orders', payload).then((r) => r.data);
export const getSessionApi = (sessionId) =>
  axiosClient.get(`/sessions/${sessionId}`).then((r) => r.data);
export const getWaiterOrdersApi = ordersApi.getWaiterDashboard;
export const acceptOrderApi = ordersApi.acceptOrder;
export const rejectOrderApi = (id, payload) =>
  axiosClient.patch(`/orders/${id}/reject`, payload).then((r) => r.data);
export const cancelOrderApi = ordersApi.cancelOrderWithPin;
export const cancelOrderItemApi = ordersApi.cancelItemWithPin;
export const serveOrderItemApi = ordersApi.markItemServed;
