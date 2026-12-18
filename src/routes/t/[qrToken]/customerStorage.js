const storageKey = (qrToken) => `cafe_qr_guest_${qrToken}`;

export const getSavedGuestSession = (qrToken) => {
  try {
    const raw = localStorage.getItem(storageKey(qrToken));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveGuestSession = (qrToken, data) => {
  try {
    localStorage.setItem(storageKey(qrToken), JSON.stringify({ ...data, qrToken }));
  } catch {
    // Ignore storage quota errors
  }
};

export const clearGuestSession = (qrToken) => {
  try {
    localStorage.removeItem(storageKey(qrToken));
  } catch {
    // Ignore
  }
};
