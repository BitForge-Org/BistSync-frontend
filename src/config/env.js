const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5001';
const isLocalHost =
  typeof window !== 'undefined' &&
  /^(localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(window.location.hostname);

const apiUrl = import.meta.env.VITE_API_URL || `${origin}/api`;
const derivedSocketUrl = apiUrl.replace(/\/api\/?$/, '');
const rawSocketUrl = import.meta.env.VITE_SOCKET_URL || '';
const safeSocketUrl =
  !isLocalHost && /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(rawSocketUrl)
    ? derivedSocketUrl
    : rawSocketUrl || derivedSocketUrl;

const env = {
  API_URL: apiUrl,
  SOCKET_URL: safeSocketUrl,
};

export default env;
