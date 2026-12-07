'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { errorMessage } from './format';

export function useResource<T>(path: string, interval = 0) {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>();
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const data = await api<T>(path, { signal: controller.signal });
        if (!controller.signal.aborted) setResult({ path, data });
      } catch (reason) {
        if (!controller.signal.aborted) setResult((current) => ({
          path, data: current?.path === path ? current.data : undefined, error: errorMessage(reason),
        }));
      }
    }
    void load();
    const timer = interval ? window.setInterval(load, interval) : undefined;
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [path, interval, version]);

  const current = result?.path === path ? result : undefined;
  return { data: current?.data, error: current?.error, pending: !current, refresh };
}
