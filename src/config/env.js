const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5001';
const apiUrl = import.meta.env.VITE_API_URL || `${origin}/api`;
const derivedSocketUrl = apiUrl.replace(/\/api\/?$/, '');

const env = {
  API_URL: apiUrl,
  SOCKET_URL: import.meta.env.VITE_SOCKET_URL || derivedSocketUrl,
};

export default env;
