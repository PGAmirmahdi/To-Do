export type AlertKind = 'success' | 'info' | 'error';

export type TaskAlert = {
  id: string;
  kind: AlertKind;
  title: string;
  detail: string;
  occurredAt: string;
  taskId?: number;
};

export type Notice = {
  id: string;
  created_at: string;
  read_at: string | null;
  data: { title: string; body: string; card_id?: number; type: string; status?: string };
};

export const alertLabels: Record<AlertKind, string> = {
  success: 'موفق',
  info: 'اطلاع‌رسانی',
  error: 'ناموفق',
};

export function taskResult(status: string): { kind: AlertKind; title: string } {
  if (status === 'done') return { kind: 'success', title: 'وظیفه انجام شد' };
  if (status === 'canceled') return { kind: 'error', title: 'وظیفه لغو شد' };
  return { kind: 'info', title: 'وظیفه بازگشایی شد' };
}

export function noticeAlert({ id, data, created_at }: Notice): TaskAlert {
  const visual = data.type === 'admin_task_status_changed' && data.status
    ? taskResult(data.status)
    : { kind: 'info' as const, title: data.title };

  return {
    id,
    ...visual,
    occurredAt: created_at,
    detail: data.body,
    taskId: data.card_id,
  };
}
