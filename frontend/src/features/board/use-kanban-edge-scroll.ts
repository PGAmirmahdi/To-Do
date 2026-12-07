import { useEffect, type RefObject } from 'react';

export function useKanbanEdgeScroll(grid: RefObject<HTMLDivElement | null>, pointerDrag: boolean) {
  useEffect(() => {
    const node = grid.current;
    if (!pointerDrag || !node) return;

    let pointer: PointerEvent | undefined;
    let frame: number;
    const move = (event: PointerEvent) => { if (event.isPrimary) pointer = event; };

    function scroll() {
      frame = requestAnimationFrame(scroll);
      if (!node || !pointer || node.scrollWidth <= node.clientWidth) return;

      const { left, right, top, bottom, width } = node.getBoundingClientRect();
      if (pointer.y < top || pointer.y > bottom || pointer.x < left || pointer.x > right) return;

      const edge = Math.min(56, width / 4);
      const towardLeft = Math.max(0, left + edge - pointer.x);
      const towardRight = Math.max(0, pointer.x - right + edge);
      // The browser clamps scrollLeft to the actual range, including negative values in RTL.
      if (towardLeft || towardRight) node.scrollLeft += (towardRight - towardLeft) / edge * 16;
    }

    window.addEventListener('pointermove', move, { passive: true });
    frame = requestAnimationFrame(scroll);
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, [grid, pointerDrag]);
}
