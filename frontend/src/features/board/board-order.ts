import { arrayMove } from '@dnd-kit/sortable';
import type { Board, TaskBox } from './types';

export function boxesOrder(board: Board, fromId: number, toId: number) {
  const from = board.boxes.findIndex((box) => box.id === fromId);
  const to = board.boxes.findIndex((box) => box.id === toId);
  if (from < 0 || to < 0 || from === to) return [];
  return arrayMove(board.boxes, from, to).map((box, index) => ({ id: box.id, sort_order: index + 1 }));
}

export function cardsOrder(source: TaskBox, destination: TaskBox, cardId: number, destinationCardId?: number) {
  const sourceIds = source.cards.filter((card) => !card.is_archived).map((card) => card.id);
  const from = sourceIds.indexOf(cardId);
  if (from < 0) return [];
  const position = (ids: number[]) => {
    const target = ids.indexOf(destinationCardId ?? -1);
    return target < 0 ? ids.length : target;
  };
  const rows = (box: TaskBox, ids: number[]) => ids.map((id, index) => ({ id, box_id: box.id, sort_order: index + 1 }));
  if (source.id === destination.id) {
    const to = Math.min(sourceIds.length - 1, position(sourceIds));
    return from === to ? [] : rows(source, arrayMove(sourceIds, from, to));
  }
  const destinationIds = destination.cards.filter((card) => !card.is_archived).map((card) => card.id);
  destinationIds.splice(position(destinationIds), 0, cardId);
  return [...rows(source, sourceIds.filter((id) => id !== cardId)), ...rows(destination, destinationIds)];
}
