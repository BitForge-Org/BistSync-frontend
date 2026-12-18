import axiosClient from './axiosClient';

export const loginApi = (payload) => axiosClient.post('/auth/login', payload).then((r) => r.data);
export const refreshApi = () => axiosClient.post('/auth/refresh', {}).then((r) => r.data);
export const logoutApi = () => axiosClient.post('/auth/logout', {}).then((r) => r.data);
export const logoutAllApi = () => axiosClient.post('/auth/logout-all', {}).then((r) => r.data);
export const getMeApi = () => axiosClient.get('/auth/me').then((r) => r.data);
export const listStaffApi = () => axiosClient.get('/auth/staff').then((r) => r.data);
export const createStaffApi = (payload) => axiosClient.post('/auth/staff', payload).then((r) => r.data);
