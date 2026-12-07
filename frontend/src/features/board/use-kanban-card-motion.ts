import { useLayoutEffect, useRef, type RefObject } from 'react';
import type { Board } from './types';

export function useKanbanCardMotion(grid: RefObject<HTMLDivElement | null>, layout: Board['boxes']) {
  const positions = useRef(new Map<HTMLElement, number>());
  const animations = useRef(new WeakMap<HTMLElement, Animation>());

  useLayoutEffect(() => {
    const snapshot = positions.current;
    if (!snapshot.size) return;
    positions.current = new Map();

    for (const [node, top] of snapshot) {
      if (!node.isConnected) continue;
      animations.current.get(node)?.cancel();
      const offset = top - node.getBoundingClientRect().top;
      if (Math.abs(offset) < 1) continue;

      const animation = node.animate([
        { transform: 'translateY(' + offset + 'px)' },
        { transform: 'translateY(0px)' },
      ], { duration: 180, easing: 'ease-out' });
      animations.current.set(node, animation);
    }
  }, [layout]);

  function capture(before: Board, after: Board, activeId: number) {
    const root = grid.current;
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    before.boxes.forEach((box, index) => {
      if (box === after.boxes[index]) return;
      root.querySelectorAll<HTMLElement>('[data-box-id="' + box.id + '"] [data-card-id]').forEach((node) => {
        // Start from the rendered position, including any interrupted motion.
        if (Number(node.dataset.cardId) !== activeId) positions.current.set(node, node.getBoundingClientRect().top);
      });
    });
  }

  return capture;
}
