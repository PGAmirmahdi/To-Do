'use client';

import { useEffect, useState } from 'react';
import { usePanelPresence } from './panel-realtime';
import type { Status } from 'src/features/board/types';

export type BoardChange = {
  board_id: number;
  type: string;
  actor_id: number;
  card_id: number | null;
  status: Status | null;
  occurred_at: string;
};

export function useLiveBoard(boardId: number | undefined, refresh: () => void, onChange: (event: BoardChange) => void) {
  const presence = usePanelPresence(boardId ? 'admin.task-board.' + boardId : undefined);
  const [lastChange, setLastChange] = useState<BoardChange>();
  const { channel, ready } = presence;

  useEffect(() => {
    if (!channel || !ready) return;
    function updated(event: BoardChange) {
      if (event.board_id !== boardId) return;
      setLastChange(event);
      onChange(event);
      refresh();
    }
    channel.bind('task-board.updated', updated);
    refresh();
    return () => { channel.unbind('task-board.updated', updated); };
  }, [boardId, channel, onChange, ready, refresh]);

  return { ...presence, change: lastChange?.board_id === boardId ? lastChange : undefined };
}
