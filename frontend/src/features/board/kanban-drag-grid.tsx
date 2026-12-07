import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box } from '@mui/material';
import {
  DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, PointerSensor, useSensor, useSensors,
  type DragEndEvent, type DragOverEvent, type DragStartEvent,
} from '@dnd-kit/core';
import { horizontalListSortingStrategy, SortableContext } from '@dnd-kit/sortable';

import { post } from 'src/lib/api';
import { errorMessage } from 'src/lib/format';
import { boxesOrder, cardsOrder, findCardBox, moveBox } from './board-order';
import { KanbanColumn, KanbanDragPreview, type ColumnActions } from './kanban-column';
import { boardCollisions, boardKeyboardCoordinates, canDropInBox, dropBoxId, getDragItem, projectCard, type BoardDrag } from './kanban-drag';
import { usePublishBoardDrag, type BoardPresence } from './live-board-drag';
import { RemoteBoardDragLayer } from './remote-board-drag-layer';
import type { DecisionFeedback } from './task-decision';
import type { Board } from './types';
import { useKanbanCardMotion } from './use-kanban-card-motion';
import { useKanbanEdgeScroll } from './use-kanban-edge-scroll';
import entrance from './kanban-entrance.module.css';

const measuring = { droppable: { strategy: MeasuringStrategy.Always } };

export function KanbanDragGrid({ board, canWrite, sortable, accountId, actions, refresh, setError, live, feedback }: {
  board: Board;
  canWrite: boolean;
  sortable: boolean;
  accountId: number;
  actions: ColumnActions;
  refresh: () => void;
  setError: (message: string) => void;
  live: BoardPresence;
  feedback?: DecisionFeedback;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const activeDrag = useRef<BoardDrag | null>(null);
  const [drag, setDrag] = useState<BoardDrag | null>(null);
  const [save, setSave] = useState<{ base: Board; next: Board; pending: boolean }>();
  const [pointerDrag, setPointerDrag] = useState(false);
  const [entering, setEntering] = useState(true);
  const busy = save?.pending ?? false;
  const current = save && (save.pending || save.base === board) ? save.next : board;
  const visible = drag?.preview ?? current;
  const captureCardMotion = useKanbanCardMotion(grid, visible.boxes);
  const pointerCardDrag = pointerDrag && drag?.active.type === 'card';
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: (event, context) =>
      activeDrag.current ? boardKeyboardCoordinates(event, context, activeDrag.current, accountId) : undefined }),
  );
  useKanbanEdgeScroll(grid, pointerDrag);
  const liveDrag = usePublishBoardDrag(grid, live);

  useEffect(() => {
    // Keep the stagger scoped to the current load, including during later realtime updates.
    const timer = window.setTimeout(() => setEntering(false), 700);
    return () => window.clearTimeout(timer);
  }, []);

  function showDrag(next: BoardDrag | null) {
    activeDrag.current = next;
    setDrag(next);
  }

  function start({ active, activatorEvent }: DragStartEvent) {
    const item = getDragItem(active.data.current);
    const box = current.boxes.find((column) => column.id === item?.boxId);
    if (!box || !item) return;

    if (activatorEvent instanceof PointerEvent) {
      setPointerDrag(true);
      liveDrag.start(item, activatorEvent);
    }
    if (item.type === 'box') {
      showDrag({ initial: current, preview: current, active: { type: 'box', box } });
    } else {
      const card = box.cards.find((task) => task.id === item.cardId);
      if (card) showDrag({ initial: current, preview: current, active: { type: 'card', card } });
    }
  }

  function clearDrag() {
    liveDrag.end();
    setPointerDrag(false);
    showDrag(null);
  }

  function over(event: DragOverEvent) {
    const dragging = activeDrag.current;
    const target = dropBoxId(event);
    if (!dragging || dragging.active.type !== 'card' || target === undefined || !canDropInBox(dragging, target, accountId)) return;
    const preview = projectCard(dragging, event, true);
    if (preview !== dragging.preview) {
      if (pointerCardDrag) captureCardMotion(dragging.preview, preview, dragging.active.card.id);
      showDrag({ ...dragging, preview });
    }
  }

  async function end(event: DragEndEvent) {
    const dragging = activeDrag.current;
    const target = dropBoxId(event);
    clearDrag();
    if (!dragging || target === undefined || !sortable || busy || !canDropInBox(dragging, target, accountId)) return;

    let next: Board;
    let request: () => Promise<{ data: Board }>;
    if (dragging.active.type === 'box') {
      next = moveBox(dragging.initial, dragging.active.box.id, target);
      if (next === dragging.initial) return;
      request = () => post('task-board/boxes/reorder', { boxes: boxesOrder(next) });
    } else {
      next = projectCard(dragging, event, false);
      const cardId = dragging.active.card.id;
      const from = findCardBox(dragging.initial, cardId);
      const to = findCardBox(next, cardId);
      if (!from || !to) return;
      if (from.id === to.id && from.cards.findIndex((card) => card.id === cardId) === to.cards.findIndex((card) => card.id === cardId)) return;
      request = () => post('task-board/cards/reorder', { cards: cardsOrder(next, [from.id, to.id]) });
    }

    setSave({ base: board, next, pending: true });
    setError('');
    try {
      const result = await request();
      setSave({ base: board, next: result.data, pending: false });
    } catch (reason) {
      setSave(undefined);
      setError(errorMessage(reason));
    } finally {
      refresh();
    }
  }

  // The horizontal strategy uses screen order, while the board data is ordered from the right.
  const columns = visible.boxes.map(({ id }) => 'box-' + id).reverse();

  return <DndContext sensors={sensors} measuring={measuring} autoScroll={{ canScroll: (node) => node !== grid.current }}
    collisionDetection={(args) => activeDrag.current
      ? boardCollisions(args, activeDrag.current, accountId, grid.current?.getBoundingClientRect())
      : []}
    onDragStart={start} onDragOver={over} onDragEnd={end} onDragCancel={clearDrag}
    accessibility={{ screenReaderInstructions: {
      draggable: 'برای بلند کردن کارت یا ستون فاصله را بزنید. با پیکان‌ها جابه‌جا کنید، با فاصله رها کنید یا با کلید Escape لغو کنید.',
    } }}>
    <SortableContext items={columns} strategy={horizontalListSortingStrategy}>
      <Box sx={{ position: 'relative', minWidth: 0 }}>
        <Box ref={grid} className={entrance.grid} data-kanban-grid data-entering={entering || undefined}
          onPointerDownCapture={() => setEntering(false)} onFocusCapture={() => setEntering(false)}
          sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', overflowX: 'auto', minHeight: 230, pb: 2 }}>
          {visible.boxes.map((box, columnIndex) => <KanbanColumn key={box.id} box={box} columnIndex={columnIndex} canWrite={canWrite} sortable={sortable} busy={busy}
            actions={actions} feedback={feedback} pointerCardDrag={pointerCardDrag} />)}
        </Box>
        <RemoteBoardDragLayer board={current} grid={grid} live={live} accountId={accountId} />
      </Box>
    </SortableContext>
    {typeof document !== 'undefined' && createPortal(
      <DragOverlay zIndex={1400} style={{ pointerEvents: 'none' }}>
        {drag && <KanbanDragPreview active={drag.active} />}
      </DragOverlay>,
      document.body,
    )}
  </DndContext>;
}
