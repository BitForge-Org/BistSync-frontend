const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5001';

const env = {
  API_URL: import.meta.env.VITE_API_URL || `${origin}/api`,
  SOCKET_URL: import.meta.env.VITE_SOCKET_URL || origin,
};

export default env;
