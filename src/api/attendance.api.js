import axiosClient from './axiosClient';

export const attendanceApi = {
  clockIn: (payload = {}) =>
    axiosClient.post('/attendance/clock-in', payload).then((res) => res.data),

  clockOut: (payload = {}) =>
    axiosClient.post('/attendance/clock-out', payload).then((res) => res.data),

  getMe: () =>
    axiosClient.get('/attendance/me').then((res) => res.data),

  getSummary: (params = {}) =>
    axiosClient.get('/attendance/summary', { params }).then((res) => res.data),
};
