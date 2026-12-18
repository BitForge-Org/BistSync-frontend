import { useCallback, useEffect, useRef, useState } from 'react';

export function useSoundAlert() {
  const audioCtxRef = useRef(null);
  const [isUnlocked, setIsUnlocked] = useState(false);

  const ensureContext = useCallback(() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    return audioCtxRef.current;
  }, []);

  const unlockAudio = useCallback(async () => {
    const ctx = ensureContext();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      setIsUnlocked(ctx.state === 'running');
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }, [ensureContext]);

  useEffect(() => {
    const ctx = ensureContext();
    if (ctx && ctx.state === 'running') {
      setIsUnlocked(true);
    }
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [ensureContext]);

  const playChime = useCallback(
    async (type = 'order') => {
      const ctx = ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        try {
          await ctx.resume();
        } catch {
          return;
        }
      }
      setIsUnlocked(ctx.state === 'running');
      if (ctx.state !== 'running') return;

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
    },
    [ensureContext]
  );

  return { isUnlocked, unlockAudio, playChime };
}
