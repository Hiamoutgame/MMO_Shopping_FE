import { useEffect, useState } from 'react';

export interface CountdownState {
  remainingMs: number;
  text: string;
  isExpired: boolean;
}

/**
 * Live 1-second countdown until an ISO timestamp expires.
 */
export function useCountdown(expiresAt: string | null | undefined): CountdownState | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!expiresAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  if (!expiresAt) return null;
  const target = new Date(expiresAt).getTime();
  if (Number.isNaN(target)) return null;

  const remainingMs = Math.max(0, target - now);
  const totalSeconds = Math.floor(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return {
    remainingMs,
    text: `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
    isExpired: remainingMs <= 0,
  };
}
