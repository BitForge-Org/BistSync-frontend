import { useCallback, useEffect, useState } from 'react';
import { notifyOrderAlert } from '../utils/orderAlerts';

let sharedAudioCtx = null;

function getSharedAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function useSoundAlert() {
  const [isUnlocked, setIsUnlocked] = useState(() => {
    const ctx = getSharedAudioContext();
    return Boolean(ctx && ctx.state === 'running');
  });

  const unlockAudio = useCallback(async () => {
    const ctx = getSharedAudioContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      if (ctx.state === 'running') {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
        setIsUnlocked(true);
        console.info('[sound] AudioContext unlocked');
        return true;
      }
      setIsUnlocked(false);
      return false;
    } catch (err) {
      console.warn('[sound] AudioContext unlock failed:', err?.message || err);
      return false;
    }
  }, []);

  useEffect(() => {
    const ctx = getSharedAudioContext();
    if (ctx && ctx.state === 'running') {
      setIsUnlocked(true);
      return undefined;
    }

    const handleFirstGesture = () => {
      unlockAudio();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, [unlockAudio]);

  const playChime = useCallback(async (type = 'order') => {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (err) {
        console.warn('[sound] Chime blocked by autoplay policy:', err?.message || err);
        return;
      }
    }
    setIsUnlocked(ctx.state === 'running');
    if (ctx.state !== 'running') {
      console.warn('[sound] AudioContext not running, chime skipped');
      return;
    }

    console.info(`[sound] Playing ${type} chime`);
    const now = ctx.currentTime;
    const notes = type === 'ready' ? [659.25, 880] : [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.26);
    });
  }, []);

  return {
    isUnlocked,
    unlockAudio,
    playChime,
    notifyOrder: (opts) => notifyOrderAlert({ ...opts, playChime }),
  };
}
