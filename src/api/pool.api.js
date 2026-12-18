import axiosClient from './axiosClient';

export const poolApi = {
  // Public QR Guest Wallet Endpoints
  requestQrWalletTopup: (qrToken, { customerId, sessionId, minutes, amountPaid, paymentMethod }) =>
    axiosClient
      .post(`/public/t/${qrToken}/wallet/topup`, {
        customerId,
        sessionId,
        minutes,
        amountPaid,
        paymentMethod,
      })
      .then((res) => res.data),

  getCustomerWalletPublic: (customerId, { sessionId, qrToken } = {}) =>
    axiosClient
      .get(`/public/customers/${customerId}/wallet`, {
        params: {
          ...(sessionId ? { sessionId } : {}),
          ...(qrToken ? { qrToken } : {}),
        },
      })
      .then((res) => res.data),

  // Staff / Manager Wallet Approval & Direct Counter Recharge
  getPendingTopups: () =>
    axiosClient.get('/wallet-transactions/pending').then((res) => res.data),

  approveTopup: (transactionId, idempotencyKey = `approve-${transactionId}`) =>
    axiosClient
      .patch(
        `/wallet-transactions/${transactionId}/approve`,
        {},
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
      )
      .then((res) => res.data),

  rejectTopup: (transactionId, reason = '') =>
    axiosClient
      .patch(`/wallet-transactions/${transactionId}/reject`, { reason })
      .then((res) => res.data),

  directCounterRecharge: ({
    name,
    phone,
    minutes,
    amountPaid,
    paymentMethod,
    notes,
    idempotencyKey,
  }) =>
    axiosClient
      .post(
        '/customers/wallet/recharge',
        {
          name,
          phone,
          minutes,
          amountPaid,
          paymentMethod,
          notes,
        },
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
      )
      .then((res) => res.data),

  getCustomerWalletByPhone: (phone) =>
    axiosClient.get(`/customers/${encodeURIComponent(phone)}/wallet`).then((res) => res.data),

  searchCustomers: (q = '') =>
    axiosClient
      .get('/customers/search', { params: { q } })
      .then((res) => res.data),

  getWalletDashboard: (search = '') =>
    axiosClient
      .get('/wallets/dashboard', { params: search ? { search } : {} })
      .then((res) => res.data),

  getWalletRecharges: ({ status = 'ALL', search = '' } = {}) =>
    axiosClient
      .get('/wallets/recharges', {
        params: {
          ...(status && status !== 'ALL' ? { status } : {}),
          ...(search ? { search } : {}),
        },
      })
      .then((res) => res.data),

  startPoolTimer: (payload) =>
    axiosClient.post('/pool/start', payload).then((res) => res.data),

  stopPoolTimer: (poolLogId) =>
    axiosClient.post(`/pool/${poolLogId}/stop`).then((res) => res.data),
};
