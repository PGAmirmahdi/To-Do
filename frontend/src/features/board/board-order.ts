import { arrayMove } from '@dnd-kit/sortable';
import type { Board, TaskBox } from './types';

export function findCardBox(board: Board, cardId: number) {
  return board.boxes.find((box) => box.cards.some((card) => card.id === cardId));
}

export function moveBox(board: Board, fromId: number, toId: number): Board {
  const from = board.boxes.findIndex((box) => box.id === fromId);
  const to = board.boxes.findIndex((box) => box.id === toId);
  if (from < 0 || to < 0 || from === to) return board;

  return { ...board, boxes: arrayMove(board.boxes, from, to) };
}

export function moveCard(board: Board, source: TaskBox, target: TaskBox, cardId: number, index: number): Board {
  const from = source.cards.findIndex((card) => card.id === cardId);
  if (from < 0) return board;

  if (source.id === target.id) {
    if (from === index) return board;

    return {
      ...board,
      boxes: board.boxes.map((box) => box.id === source.id
        ? { ...box, cards: arrayMove(box.cards, from, index) }
        : box),
    };
  }

  const card = { ...source.cards[from], box_id: target.id };
  return {
    ...board,
    boxes: board.boxes.map((box) => {
      if (box.id === source.id) return { ...box, cards: box.cards.filter((item) => item.id !== cardId) };
      if (box.id === target.id) {
        return { ...box, cards: [...box.cards.slice(0, index), card, ...box.cards.slice(index)] };
      }
      return box;
    }),
  };
}

export function boxesOrder(board: Board) {
  return board.boxes.map((box, index) => ({ id: box.id, sort_order: index + 1 }));
}

export function cardsOrder(board: Board, boxIds: number[]) {
  return board.boxes.filter((box) => boxIds.includes(box.id)).flatMap((box) =>
    box.cards.filter((card) => !card.is_archived).map((card, index) => ({
      id: card.id, box_id: box.id, sort_order: index + 1,
    })));
}
