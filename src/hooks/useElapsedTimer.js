import { useEffect, useState } from 'react';

export function useElapsedTimer(createdAt) {
  const [elapsedSecs, setElapsedSecs] = useState(() =>
    createdAt ? Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000)) : 0
  );

  useEffect(() => {
    if (!createdAt) return undefined;
    const update = () => {
      setElapsedSecs(Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 1000)));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [createdAt]);

  const mins = Math.floor(elapsedSecs / 60);
  const secs = elapsedSecs % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const urgency = mins >= 20 ? 'critical' : mins >= 10 ? 'warning' : 'normal';

  return { elapsedSecs, elapsedSeconds: elapsedSecs, mins, formatted, urgency };
}
