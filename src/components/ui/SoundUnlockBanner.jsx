import React from 'react';
import { Volume2 } from 'lucide-react';
import Button from './Button';

export default function SoundUnlockBanner({ isUnlocked, onUnlock }) {
  if (isUnlocked) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
      <div className="flex items-center gap-2">
        <Volume2 className="h-4 w-4 shrink-0" />
        <span>Enable audio alerts to hear incoming orders and kitchen chimes.</span>
      </div>
      <Button size="sm" onClick={onUnlock}>
        Enable Sound
      </Button>
    </div>
  );
}
