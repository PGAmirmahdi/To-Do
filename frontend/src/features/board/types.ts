export type Status = 'pending' | 'done' | 'canceled';
export const statuses: Record<Status, string> = { pending: 'در انتظار', done: 'انجام‌شده', canceled: 'لغوشده' };
export const statusColors = { pending: 'warning', done: 'success', canceled: 'error' } as const;

export type Person = { id: number; name: string; avatar_index: number | null };
export type FileAttachment = { id: number; name: string; url: string; size: number };
export type DecisionNote = { id: string; text: string; decision: Status; author_name: string; is_read: boolean };
export type Task = {
  id: number; title: string; description: string | null; box_id: number; sort_order: number;
  status: Status; assignees: Person[]; attachments: FileAttachment[]; attachment_count: number;
  creator: Person | null; decided_by: Person | null; archived_by: Person | null;
  decision_note: DecisionNote | null; is_archived: boolean; archived_at: string | null;
  decided_at: string | null; created_at: string; updated_at: string;
  can_edit: boolean; can_reorder: boolean; can_archive: boolean; can_decide: boolean; can_edit_decision_note: boolean;
};
export type TaskBox = {
  id: number; title: string; sort_order: number; members: Person[]; cards: Task[];
  can_edit: boolean; can_delete: boolean;
};
export type BoardSummary = Record<Status | 'cards' | 'boxes' | 'archived', number>;
export type Board = { id: number; title: string; summary: BoardSummary; boxes: TaskBox[] };
export type BoardPayload = { data: Board; users: Person[] };
