import { closestCorners, type CollisionDetection, type DragOverEvent, type KeyboardCoordinateGetter } from '@dnd-kit/core';
import { findCardBox, moveCard } from './board-order';
import type { Board, Task, TaskBox } from './types';

export type DragItem = { type: 'box'; boxId: number } | { type: 'card'; boxId: number; cardId: number };
export type BoardDrag = {
  initial: Board;
  preview: Board;
  active: { type: 'box'; box: TaskBox } | { type: 'card'; card: Task };
};

type Candidate = Parameters<CollisionDetection>[0]['droppableContainers'][number];

export function getDragItem(data: Candidate['data']['current']): DragItem | undefined {
  return data?.type === 'box' || data?.type === 'card' ? data as DragItem : undefined;
}

export function canDropInBox(drag: BoardDrag, boxId: number, userId: number) {
  if (drag.active.type === 'box' || drag.active.card.box_id === boxId) return true;
  return drag.initial.boxes.find((box) => box.id === boxId)?.members.some((user) => user.id === userId) ?? false;
}

function allowedCandidates(drag: BoardDrag, candidates: Candidate[], userId: number) {
  return candidates.filter(({ data }) => {
    const item = getDragItem(data.current);
    if (!item) return false;
    return drag.active.type === 'box' ? item.type === 'box' : canDropInBox(drag, item.boxId, userId);
  });
}

function cardsOrEmptyBoxes(candidates: Candidate[]) {
  const filled = new Set(candidates.filter(({ data }) => data.current?.type === 'card').map(({ data }) => data.current?.boxId));
  return candidates.filter(({ data }) => data.current?.type === 'card' || !filled.has(data.current?.boxId));
}

export function boardCollisions(args: Parameters<CollisionDetection>[0], drag: BoardDrag, userId: number, viewport?: DOMRect) {
  const allowed = allowedCandidates(drag, args.droppableContainers, userId);
  const pointer = args.pointerCoordinates;
  if (!pointer) {
    return closestCorners({ ...args, droppableContainers: cardsOrEmptyBoxes(allowed) });
  }

  if (!viewport || pointer.x < viewport.left || pointer.x > viewport.right
    || pointer.y < viewport.top || pointer.y > viewport.bottom) return [];
  const column = allowed.find(({ data, id }) => {
    const rect = args.droppableRects.get(id);
    return data.current?.type === 'box' && rect && pointer.x >= rect.left && pointer.x <= rect.right;
  });
  if (!column) return [];

  const overColumn = [{ id: column.id }];
  if (drag.active.type === 'box') return overColumn;

  const box = drag.preview.boxes.find(({ id }) => id === column.data.current?.boxId);
  if (!box) return [];

  // The moving placeholder occupies a slot but must not set an insertion threshold.
  const activeCardId = drag.active.card.id;
  const remaining = box.cards.filter((card) => card.id !== activeCardId);
  const next = remaining.findIndex((card) => {
    const rect = args.droppableRects.get('card-' + card.id);
    return rect && pointer.y < rect.top + rect.height / 2;
  });
  const cardIndex = next < 0 ? remaining.length : next;
  const atSlot = box.cards[cardIndex];
  return [{ id: atSlot ? 'card-' + atSlot.id : column.id, data: { boxId: box.id, cardIndex } }];
}

function cardPlacement(event: DragOverEvent) {
  // The collision keeps its column when the active card's sortable ref remounts there.
  const slot = event.collisions?.[0]?.data;
  return typeof slot?.boxId === 'number' && typeof slot.cardIndex === 'number'
    ? { boxId: slot.boxId, index: slot.cardIndex }
    : undefined;
}

export function dropBoxId(event: DragOverEvent) {
  return cardPlacement(event)?.boxId ?? getDragItem(event.over?.data.current)?.boxId;
}

export function boardKeyboardCoordinates(
  event: KeyboardEvent,
  { context }: Parameters<KeyboardCoordinateGetter>[1],
  drag: BoardDrag,
  userId: number,
) {
  const horizontal = event.code === 'ArrowLeft' || event.code === 'ArrowRight';
  if (!horizontal && event.code !== 'ArrowUp' && event.code !== 'ArrowDown') return;
  event.preventDefault();
  if (!horizontal && drag.active.type === 'box') return;

  const { active, over, collisionRect, droppableContainers, droppableRects } = context;
  if (!active || !collisionRect) return;

  const current = getDragItem(over?.data.current) ?? getDragItem(active.data.current);
  const direction = event.code === 'ArrowLeft' || event.code === 'ArrowUp' ? -1 : 1;
  const origin = horizontal ? collisionRect.left : collisionRect.top;
  const allowed = cardsOrEmptyBoxes(allowedCandidates(drag, droppableContainers.getEnabled(), userId));
  const candidates = allowed.filter(({ id, data }) => {
    const item = getDragItem(data.current);
    const rect = droppableRects.get(id);
    if (id === active.id || id === over?.id || !item || !rect) return false;
    if (drag.active.type === 'card' && (item.boxId !== current?.boxId) !== horizontal) return false;
    return ((horizontal ? rect.left : rect.top) - origin) * direction > 1;
  });
  const closest = closestCorners({ active, collisionRect, droppableRects, droppableContainers: candidates, pointerCoordinates: null })[0];
  const rect = closest && droppableRects.get(closest.id);

  if (rect) return { x: rect.left, y: rect.top };
}

export function projectCard(drag: BoardDrag, event: DragOverEvent, keyboardCrossOnly: boolean): Board {
  const { active, over } = event;
  if (drag.active.type !== 'card') return drag.preview;

  const cardId = drag.active.card.id;
  const source = findCardBox(drag.preview, cardId);
  const placement = cardPlacement(event);
  const destination = getDragItem(over?.data.current);
  const target = drag.preview.boxes.find((box) => box.id === (placement?.boxId ?? destination?.boxId));
  if (!source || !target) return drag.preview;

  if (placement) return moveCard(drag.preview, source, target, cardId, placement.index);
  if (!over || !destination) return drag.preview;
  if (destination.type === 'card' && destination.cardId === cardId) return drag.preview;
  if (keyboardCrossOnly && source.id === target.id) return drag.preview;

  const overIndex = destination.type === 'card'
    ? target.cards.findIndex((card) => card.id === destination.cardId)
    : -1;
  const rect = active.rect.current.translated;
  const insertAfter = source.id !== target.id && rect && rect.top + rect.height / 2 > over.rect.top + over.rect.height / 2;
  const index = overIndex < 0
    ? target.cards.length - Number(source.id === target.id)
    : overIndex + Number(insertAfter);

  return moveCard(drag.preview, source, target, cardId, index);
}
