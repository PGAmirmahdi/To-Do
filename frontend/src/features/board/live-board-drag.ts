import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { usePanelPresence } from 'src/lib/panel-realtime';
import type { DragItem } from './kanban-drag';

export type BoardPresence = Pick<ReturnType<typeof usePanelPresence>, 'channel' | 'members' | 'ready'>;
export type DragFrame = {
  session: string;
  kind: 'card' | 'box';
  item: number;
  inline: number;
  block: number;
  grab: number;
  offsetY: number;
};

export const DRAG_EVENT = 'client-board-drag';
export const DRAG_EXPIRY = 3_500;

export function isDragFrame(value: unknown): value is DragFrame {
  if (!value || typeof value !== 'object') return false;
  const frame = value as Partial<DragFrame>;
  return validSession(frame.session) && (frame.kind === 'card' || frame.kind === 'box')
    && typeof frame.item === 'number' && Number.isSafeInteger(frame.item) && frame.item > 0
    && inRange(frame.inline, -3_000, 100_000) && inRange(frame.block, -3_000, 100_000)
    && inRange(frame.grab, 0, 1) && inRange(frame.offsetY, 0, 300);
}

export function validSession(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9-]{8,50}$/.test(value);
}

function inRange(value: unknown, min: number, max: number) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

export function usePublishBoardDrag(grid: RefObject<HTMLDivElement | null>, { channel, ready }: BoardPresence) {
  const active = useRef<{
    frame: DragFrame; pointer: PointerEvent; lastSent: number; lastPosition: string;
  } | null>(null);

  const end = useCallback(() => {
    const current = active.current;
    active.current = null;
    if (current && channel?.subscribed) channel.trigger(DRAG_EVENT, { session: current.frame.session, ended: true });
  }, [channel]);

  const publish = useCallback(() => {
    const current = active.current;
    const node = grid.current;
    if (!current || !node || !channel?.subscribed) return;
    const { top, right } = node.getBoundingClientRect();
    const inline = Math.round(right - current.pointer.clientX - node.scrollLeft);
    const block = Math.round(current.pointer.clientY - top + node.scrollTop);
    const now = performance.now();
    const position = inline + ':' + block;
    if (position === current.lastPosition && now - current.lastSent < 900) return;

    channel.trigger(DRAG_EVENT, { ...current.frame, inline, block });
    current.lastPosition = position;
    current.lastSent = now;
  }, [channel, grid]);

  useEffect(() => {
    if (!ready || !channel) return;
    const pointerMove = (event: PointerEvent) => {
      if (active.current?.pointer.pointerId === event.pointerId) active.current.pointer = event;
    };
    const pointerEnd = (event: PointerEvent) => { if (active.current?.pointer.pointerId === event.pointerId) end(); };
    const keyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') end(); };
    window.addEventListener('pointermove', pointerMove, { passive: true });
    window.addEventListener('pointerup', pointerEnd, true);
    window.addEventListener('pointercancel', pointerEnd, true);
    window.addEventListener('keydown', keyDown, true);
    window.addEventListener('pagehide', end);
    const timer = window.setInterval(publish, 50);
    return () => {
      window.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', pointerEnd, true);
      window.removeEventListener('pointercancel', pointerEnd, true);
      window.removeEventListener('keydown', keyDown, true);
      window.removeEventListener('pagehide', end);
      window.clearInterval(timer);
      end();
    };
  }, [channel, end, publish, ready]);

  function start(item: DragItem, pointer: PointerEvent) {
    if (!ready) return;
    const id = item.type === 'card' ? item.cardId : item.boxId;
    const bounds = grid.current?.querySelector('[data-' + item.type + '-id="' + id + '"]')?.getBoundingClientRect();
    if (!bounds?.width) return;

    active.current = {
      pointer,
      lastSent: 0,
      lastPosition: '',
      frame: {
        session: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
        kind: item.type, item: id, inline: 0, block: 0,
        grab: Math.min(1, Math.max(0, (bounds.right - pointer.clientX) / bounds.width)),
        offsetY: Math.min(300, Math.max(0, pointer.clientY - bounds.top)),
      },
    };
    publish();
  }

  return { start, end };
}
