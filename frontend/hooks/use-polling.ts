'use client';

import { useEffect, useRef } from 'react';

export function usePolling(callback: () => void | Promise<void>, intervalMs: number, enabled = true) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled || intervalMs <= 0) {
      return;
    }

    const timer = setInterval(() => {
      void savedCallback.current();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [intervalMs, enabled]);
}
