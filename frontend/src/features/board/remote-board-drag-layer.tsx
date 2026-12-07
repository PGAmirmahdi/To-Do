import { useEffect, useRef, useState, type RefObject } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { UserAvatar } from 'src/components/user-avatar';
import { DRAG_EVENT, DRAG_EXPIRY, isDragFrame, validSession, type BoardPresence, type DragFrame } from './live-board-drag';
import { KanbanDragPreview } from './kanban-column';
import type { BoardDrag } from './kanban-drag';
import type { Board } from './types';

type RemoteFrame = DragFrame & { by: number; receivedAt: number };
type PositionedDrag = Pick<RemoteFrame, 'kind' | 'item'>;

function itemFor(board: Board, frame: PositionedDrag): BoardDrag['active'] | undefined {
  if (frame.kind === 'box') {
    const box = board.boxes.find((column) => column.id === frame.item);
    return box ? { type: 'box', box } : undefined;
  }
  for (const box of board.boxes) {
    const card = box.cards.find((task) => task.id === frame.item);
    if (card) return { type: 'card', card };
  }
}

export function RemoteBoardDragLayer({ board, grid, live, accountId }: {
  board: Board;
  grid: RefObject<HTMLDivElement | null>;
  live: BoardPresence;
  accountId: number;
}) {
  const [frames, setFrames] = useState<RemoteFrame[]>([]);
  const [scroll, setScroll] = useState({ left: 0, top: 0 });
  const { channel, ready, members } = live;

  const roster = useRef(members);
  useEffect(() => { roster.current = members; }, [members]);

  useEffect(() => {
    if (!channel || !ready) return;
    const node = grid.current;
    const readScroll = () => { if (node) setScroll({ left: node.scrollLeft, top: node.scrollTop }); };
    const handler = (payload: unknown, metadata?: { user_id?: string }) => {
      const by = Number(metadata?.user_id);
      if (!by || by === accountId || !roster.current.some((person) => person.id === by && person.can_write)) return;
      if (!payload || typeof payload !== 'object' || !('session' in payload) || !validSession(payload.session)) return;

      if ('ended' in payload && payload.ended === true) {
        setFrames((current) => current.filter((frame) => frame.by !== by || frame.session !== payload.session));
      } else if (isDragFrame(payload)) {
        const receivedAt = performance.now();
        setFrames((current) => [...current.filter((frame) => frame.by !== by), { ...payload, receivedAt, by }]);
      }
    };
    channel.bind(DRAG_EVENT, handler);
    node?.addEventListener('scroll', readScroll, { passive: true });
    readScroll();
    const expire = window.setInterval(() => {
      const now = performance.now();
      setFrames((current) => {
        const recent = current.filter((frame) => now - frame.receivedAt < DRAG_EXPIRY);
        return recent.length === current.length ? current : recent;
      });
    }, 750);
    return () => {
      channel.unbind(DRAG_EVENT, handler);
      node?.removeEventListener('scroll', readScroll);
      window.clearInterval(expire);
      setFrames([]);
    };
  }, [accountId, channel, grid, ready]);

  if (!ready || !frames.length) return null;
  return <Box sx={{ position: 'absolute', inset: 0, zIndex: 5, overflow: 'clip', pointerEvents: 'none' }}>
    {frames.map((frame) => {
      const person = members.find((member) => member.id === frame.by);
      const active = itemFor(board, frame);
      if (!person || !active) return null;

      return <Box key={frame.by + ':' + frame.session} data-remote-drag={frame.kind} sx={{
        position: 'absolute', insetInlineStart: 0, top: 0,
        width: frame.kind === 'box' ? { xs: 'min(82vw, 300px)', sm: 300 } : { xs: 'calc(min(82vw, 300px) - 24px)', sm: 276 },
        transition: 'transform 65ms linear',
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }} style={{ transform: 'translate3d(calc(' + -(frame.inline + scroll.left) + 'px + ' + frame.grab * 100
        + '%), ' + (frame.block - frame.offsetY - scroll.top) + 'px, 0)' }}>
        <Box sx={{ opacity: 0.9, borderRadius: 2, outline: '2px solid', outlineColor: 'primary.main' }}>
          <KanbanDragPreview active={active} />
        </Box>
        <Stack direction="row" style={{ transform: 'translate(50%, -50%)' }} sx={{
          position: 'absolute', insetInlineStart: (frame.grab * 100) + '%', top: frame.offsetY, alignItems: 'center',
        }}>
          <Typography variant="caption" sx={{
            position: 'absolute', insetInlineStart: 32, whiteSpace: 'nowrap', fontWeight: 700,
            px: 0.85, py: 0.35, bgcolor: 'primary.darker', color: 'common.white', borderRadius: 1,
          }}>{person.name}</Typography>
          <Box sx={{ borderRadius: '50%', border: '2px solid', borderColor: 'primary.main', bgcolor: 'background.paper' }}>
            <UserAvatar name={person.name} avatar_index={person.avatar_index} size={28} />
          </Box>
        </Stack>
      </Box>;
    })}
  </Box>;
}
