'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api } from 'src/lib/api';
import { noticeAlert, type Notice, type TaskAlert } from './task-alerts';
import { TaskAlertDialog } from './task-alert-dialog';

const HISTORY_LENGTH = 6;
const POLL_INTERVAL = 5_000;

type ShowTaskAlert = (alert: Omit<TaskAlert, 'id' | 'occurredAt'>) => void;

const TaskAlertContext = createContext<ShowTaskAlert | null>(null);

export function useTaskAlerts() {
  const show = useContext(TaskAlertContext);
  if (!show) throw new Error('TaskAlertProvider is required');
  return show;
}

export function TaskAlertProvider({ children }: { children: ReactNode }) {
  const seen = useRef<Set<string> | null>(null);
  const localId = useRef(0);
  const [queue, setQueue] = useState<TaskAlert[]>([]);
  const [localHistory, setLocalHistory] = useState<TaskAlert[]>([]);
  const [inboxHistory, setInboxHistory] = useState<TaskAlert[]>([]);

  const show = useCallback<ShowTaskAlert>((alert) => {
    const item = { ...alert, id: 'local-' + ++localId.current, occurredAt: new Date().toISOString() };
    setLocalHistory((items) => [item, ...items].slice(0, HISTORY_LENGTH));
    setQueue((items) => [...items, item]);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;

    async function sync() {
      if (document.hidden || loading || controller.signal.aborted) return;
      loading = true;
      try {
        const { data } = await api<{ data: Notice[] }>('notifications?page=1', { signal: controller.signal });
        if (controller.signal.aborted) return;
        const previous = seen.current;
        const incoming = previous
          ? data.filter((notice) => !notice.read_at && !previous.has(notice.id)).reverse()
          : [];

        seen.current ??= new Set();
        for (const { id } of data) seen.current.add(id);

        setInboxHistory(data.slice(0, HISTORY_LENGTH).map(noticeAlert));
        if (incoming.length) setQueue((items) => [...items, ...incoming.map(noticeAlert)]);
      } catch {
        // The inbox retains the last successful result while the connection recovers.
      } finally {
        loading = false;
      }
    }

    void sync();
    const timer = window.setInterval(sync, POLL_INTERVAL);
    document.addEventListener('visibilitychange', sync);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);

  const active = queue[0];
  const timeline = [...localHistory, ...inboxHistory]
    .sort((left, right) => Date.parse(right.occurredAt) - Date.parse(left.occurredAt))
    .slice(0, HISTORY_LENGTH);

  return (
    <TaskAlertContext.Provider value={show}>
      {children}
      {active && <TaskAlertDialog
        alert={active}
        timeline={timeline}
        remaining={queue.length - 1}
        onClose={() => setQueue((items) => items.slice(1))}
        onOpenTask={() => setQueue([])}
      />}
    </TaskAlertContext.Provider>
  );
}
