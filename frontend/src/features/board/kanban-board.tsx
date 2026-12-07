'use client';

import { useCallback, useDeferredValue, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { closestCorners, pointerWithin, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type CollisionDetection, type DragEndEvent } from '@dnd-kit/core';
import { horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Alert, Box, Button, Card, CircularProgress, MenuItem, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';

import { api, post } from 'src/lib/api';
import { errorMessage, faNumber } from 'src/lib/format';
import { useLiveBoard } from 'src/lib/use-live-board';
import { useResource } from 'src/lib/use-resource';
import { useAccount } from 'src/layouts/dashboard/account-context';
import { BoxEditor, ConfirmDelete, NewTaskEditor } from './board-dialogs';
import { boxesOrder, cardsOrder } from './board-order';
import { KanbanColumn } from './kanban-column';
import { TaskDetail } from './task-detail';
import { PersonPicker } from './person-picker';
import { statuses, type BoardPayload, type Person, type TaskBox } from './types';

type DragItem = { type: 'box' | 'card'; boxId: number; cardId?: number };
type EditorState = { type: 'box'; box?: TaskBox } | { type: 'task' | 'delete'; box: TaskBox };

const collisionDetection: CollisionDetection = (args) => {
  const item = args.active.data.current as DragItem;
  const candidates = args.droppableContainers.filter(({ id, data }) =>
    id !== args.active.id && (item.type === 'card' || data.current?.type === 'box'));
  const context = { ...args, droppableContainers: candidates };
  if (!args.pointerCoordinates) return closestCorners(context);
  const pointer = pointerWithin(context);
  if (item.type === 'card') {
    const target = pointer.find(({ id }) => String(id).startsWith('card-'));
    if (target) return [target];
  }
  return pointer;
};

export function KanbanBoard() {
  const account = useAccount();
  if (!account.permissions.includes('board.view')) return <Alert severity="warning">به برد وظایف دسترسی ندارید.</Alert>;
  return <BoardContent canWrite={account.permissions.includes('board.write')} accountId={account.id} />;
}

function BoardContent({ canWrite, accountId }: { canWrite: boolean; accountId: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const opened = Number(params.get('card'));
  const open = (id: number) => router.replace('/board?card=' + id, { scroll: false });
  const close = () => router.replace('/board', { scroll: false });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [archive, setArchive] = useState('active');
  const [mine, setMine] = useState(false);
  const [assignees, setAssignees] = useState<Person[]>([]);
  const [editor, setEditor] = useState<EditorState>();
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const searchTerm = useDeferredValue(search);
  const filters = new URLSearchParams({ archive });
  if (searchTerm.trim()) filters.set('search', searchTerm.trim());
  if (status) filters.set('status', status);
  for (const id of mine ? [accountId] : assignees.map((person) => person.id)) {
    filters.append('user_ids[]', String(id));
  }
  const sorting = !searchTerm.trim() && !status && !mine && assignees.length === 0 && archive === 'active';
  const { data, error, pending, refresh } = useResource<BoardPayload>('task-board?' + filters.toString(), 15_000);
  const board = data?.data;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  useLiveBoard(board?.id, refresh);

  const reorder = useCallback(async ({ active, over }: DragEndEvent) => {
    if (!board || !over || active.id === over.id || busy || !sorting) return;
    const source = active.data.current as DragItem;
    const target = over.data.current as DragItem;
    setBusy(true);
    setMutationError('');
    try {
      if (source.type === 'box') {
        const boxes = boxesOrder(board, source.boxId, target.boxId);
        if (boxes.length) await post('task-board/boxes/reorder', { boxes });
      } else if (source.cardId) {
        const from = board.boxes.find(({ id }) => id === source.boxId);
        const to = board.boxes.find(({ id }) => id === target.boxId);
        if (from && to) {
          const cards = cardsOrder(from, to, source.cardId, target.cardId);
          if (cards.length) await post('task-board/cards/reorder', { cards });
        }
      }
      refresh();
    } catch (reason) { setMutationError(errorMessage(reason)); refresh(); }
    finally { setBusy(false); }
  }, [board, busy, refresh, sorting]);

  return <Stack spacing={2.75}>
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
      <Box>
        <Typography component="h1" variant="h4">برد وظایف</Typography>
        {board && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {faNumber.format(board.summary.boxes)} ستون · {faNumber.format(board.summary.cards)} وظیفه
        </Typography>}
      </Box>
      {canWrite && <Button variant="contained" sx={{ gap: 0.8, flexShrink: 0 }} onClick={() => setEditor({ type: 'box' })}>
        <AddRounded fontSize="small" />ستون جدید
      </Button>}
    </Stack>
    <Stack direction="row" sx={{ gap: 1.5, flexWrap: 'wrap' }}>
      <TextField size="small" type="search" label="جستجوی وظیفه" value={search} onChange={(event) => setSearch(event.target.value)}
        sx={{ minWidth: 220, flexGrow: { xs: 1, md: 0 } }} slotProps={{ htmlInput: { maxLength: 180 }, input: { startAdornment: <SearchRounded fontSize="small" sx={{ color: 'text.secondary', me: 1 }} /> } }} />
      <TextField select size="small" label="وضعیت" value={status} onChange={(event) => setStatus(event.target.value)} sx={{ minWidth: 130 }}>
        <MenuItem value="">همه وضعیت‌ها</MenuItem>
        {Object.entries(statuses).map(([value, label]) => <MenuItem key={value} value={value}>{label}</MenuItem>)}
      </TextField>
      <TextField select size="small" label="نمایش" value={archive} onChange={(event) => setArchive(event.target.value)} sx={{ minWidth: 130 }}>
        <MenuItem value="active">فعال</MenuItem><MenuItem value="only">آرشیو</MenuItem><MenuItem value="with">همه وظایف</MenuItem>
      </TextField>
      <Box sx={{ width: { xs: 1, sm: 245 } }}>
        <PersonPicker label="مسئول وظیفه" selected={mine ? [] : assignees} onChange={(people) => { setMine(false); setAssignees(people); }} size="small" />
      </Box>
      <Button aria-pressed={mine} variant={mine ? 'contained' : 'outlined'} onClick={() => setMine(!mine)}>وظایف من</Button>
    </Stack>
    {(error || mutationError) && <Alert severity="error" onClose={mutationError ? () => setMutationError('') : undefined}>{mutationError || error}</Alert>}
    {pending && <CircularProgress size={24} aria-label="در حال دریافت برد" />}
    {board && board.boxes.length === 0 && <Card sx={{ p: { xs: 3, md: 5 }, textAlign: 'center' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>هنوز ستونی روی برد نیست.</Typography>
      {canWrite && <Button variant="contained" onClick={() => setEditor({ type: 'box' })}>ساخت اولین ستون</Button>}
    </Card>}
    {board && board.boxes.length > 0 && <DndContext sensors={sensors} collisionDetection={collisionDetection} onDragEnd={reorder}
      accessibility={{ screenReaderInstructions: { draggable: 'برای بلند کردن کارت فاصله را بزنید، با پیکان‌ها جابه‌جا کنید و با فاصله رها کنید.' } }}>
      <SortableContext items={board.boxes.map(({ id }) => 'box-' + id)} strategy={horizontalListSortingStrategy}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', overflowX: 'auto', minHeight: 230, pb: 2 }}>
          {board.boxes.map((box) => <KanbanColumn key={box.id} box={box} canWrite={canWrite && archive !== 'only'} sorted={sorting} busy={busy}
            actions={{ open, edit: (value) => setEditor({ type: 'box', box: value }), add: (value) => setEditor({ type: 'task', box: value }),
              remove: (value) => setEditor({ type: 'delete', box: value }) }} />)}
        </Box>
      </SortableContext>
    </DndContext>}
    {editor?.type === 'box' && <BoxEditor box={editor.box} close={() => setEditor(undefined)} changed={refresh} />}
    {editor?.type === 'task' && <NewTaskEditor box={editor.box} close={() => setEditor(undefined)} changed={refresh} />}
    {editor?.type === 'delete' && <ConfirmDelete title={'حذف ستون «' + editor.box.title + '»'} description="همه وظایف و پیوست‌های این ستون برای همیشه حذف می‌شوند."
      close={() => setEditor(undefined)} remove={async () => {
        await api('task-board/boxes/' + editor.box.id, { method: 'DELETE' }); refresh();
      }} />}
    {Number.isSafeInteger(opened) && opened > 0 && <TaskDetail key={opened} id={opened} boxes={board?.boxes ?? []} memberId={accountId} close={close} changed={refresh} />}
  </Stack>;
}
