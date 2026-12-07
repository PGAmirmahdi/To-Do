import type { Metadata } from 'next';
import { Suspense } from 'react';
import { KanbanBoard } from 'src/features/board/kanban-board';

export const metadata: Metadata = { title: 'برد وظایف' };
export default function BoardPage() {
  return <Suspense fallback={null}><KanbanBoard /></Suspense>;
}
