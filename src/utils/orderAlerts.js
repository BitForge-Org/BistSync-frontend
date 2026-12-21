const ALERT_MODE_KEY = 'tabcore_alert_mode';

export function getAlertMode() {
  if (typeof window === 'undefined') return 'chime_voice';
  return localStorage.getItem(ALERT_MODE_KEY) || 'chime_voice';
}

export function setAlertMode(mode) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ALERT_MODE_KEY, mode);
}

export function speakAlert(message) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !message) return;
  if (getAlertMode() !== 'chime_voice') return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(String(message));
    utter.rate = 1.05;
    utter.volume = 1;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore speech synthesis errors on unsupported devices
  }
}

export function notifyOrderAlert({ title, body, speakText, playChime, type = 'order' }) {
  const mode = getAlertMode();
  if (mode === 'muted') return;

  if (typeof playChime === 'function') {
    playChime(type);
  }

  if (speakText && mode === 'chime_voice') {
    setTimeout(() => speakAlert(speakText), 400);
  }

  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted' &&
    document.visibilityState === 'hidden'
  ) {
    try {
      new Notification(title || 'TabCore POS', { body: body || speakText || '' });
    } catch {
      // Ignore notification errors
    }
  }
}
