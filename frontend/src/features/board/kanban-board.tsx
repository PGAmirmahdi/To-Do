'use client';

import { useCallback, useDeferredValue, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Box, Button, Card, MenuItem, Skeleton, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';

import { OnlinePeople } from 'src/components/online-people';
import { api } from 'src/lib/api';
import { faNumber } from 'src/lib/format';
import { useLiveBoard, type BoardChange } from 'src/lib/use-live-board';
import { useResource } from 'src/lib/use-resource';
import { useAccount } from 'src/layouts/dashboard/account-context';
import { BoxEditor, ConfirmDelete, NewTaskEditor } from './board-dialogs';
import { KanbanDragGrid } from './kanban-drag-grid';
import { KanbanLoading } from './kanban-loading';
import { TaskDetail } from './task-detail';
import type { DecisionFeedback, Verdict } from './task-decision';
import { PersonPicker } from './person-picker';
import { statuses, type BoardPayload, type Person, type Task, type TaskBox } from './types';

type EditorState = { type: 'box'; box?: TaskBox } | { type: 'task' | 'delete'; box: TaskBox };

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
  const [mutationError, setMutationError] = useState('');
  const [feedback, setFeedback] = useState<DecisionFeedback>();
  const searchTerm = useDeferredValue(search);
  const filters = new URLSearchParams({ archive });
  if (searchTerm.trim()) filters.set('search', searchTerm.trim());
  if (status) filters.set('status', status);
  for (const id of mine ? [accountId] : assignees.map((person) => person.id)) {
    filters.append('user_ids[]', String(id));
  }
  const sorting = !searchTerm.trim() && !status && !mine && assignees.length === 0 && archive === 'active';
  const boardPath = 'task-board?' + filters.toString();
  const { data, error, pending, refresh } = useResource<BoardPayload>(boardPath, 15_000);
  const board = data?.data;

  const receiveResult = useCallback((event: BoardChange) => {
    if (event.actor_id === accountId || !event.card_id || event.type !== 'card.decided'
      || (event.status !== 'done' && event.status !== 'canceled')) return;
    setFeedback({ id: event.occurred_at, cardId: event.card_id, status: event.status, source: 'reverb' });
  }, [accountId]);
  const live = useLiveBoard(board?.id, refresh, receiveResult);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(undefined), 1_900);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  function showResult(card: Task, verdict: Verdict, source: 'card' | 'modal') {
    setFeedback({ id: String(Date.now()), cardId: card.id, status: verdict, source });
  }

  return <Stack spacing={2.75}>
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1.5 }}>
      <Box>
        <Typography component="h1" variant="h4">برد وظایف</Typography>
        {(board || pending) && <Typography component="div" variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {board
            ? <>{faNumber.format(board.summary.boxes)} ستون · {faNumber.format(board.summary.cards)} وظیفه</>
            : <Skeleton animation={false} aria-hidden="true" width={104} />}
        </Typography>}
      </Box>
      <Stack direction="row" sx={{ gap: 1.25, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'end' }}>
        <OnlinePeople ready={live.ready} people={live.members} />
        {canWrite && <Button variant="contained" sx={{ gap: 0.8, flexShrink: 0 }} onClick={() => setEditor({ type: 'box' })}>
          <AddRounded fontSize="small" />ستون جدید
        </Button>}
      </Stack>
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
    {pending && <KanbanLoading />}
    {board && board.boxes.length === 0 && <Card sx={{ p: { xs: 3, md: 5 }, textAlign: 'center' }}>
      <Typography variant="h6" sx={{ mb: 2 }}>هنوز ستونی روی برد نیست.</Typography>
      {canWrite && <Button variant="contained" onClick={() => setEditor({ type: 'box' })}>ساخت اولین ستون</Button>}
    </Card>}
    {board && board.boxes.length > 0 && <KanbanDragGrid key={boardPath} board={board} canWrite={canWrite && archive !== 'only'}
      sortable={sorting} accountId={accountId} refresh={refresh} setError={setMutationError} live={live}
      feedback={feedback?.source === 'modal' ? undefined : feedback}
      actions={{ open, edit: (box) => setEditor({ type: 'box', box }),
        add: (box) => setEditor({ type: 'task', box }), remove: (box) => setEditor({ type: 'delete', box }),
        decided: (card, verdict) => { if (verdict) showResult(card, verdict, 'card'); refresh(); } }} />}
    {editor?.type === 'box' && <BoxEditor box={editor.box} close={() => setEditor(undefined)} changed={refresh} />}
    {editor?.type === 'task' && <NewTaskEditor box={editor.box} close={() => setEditor(undefined)} changed={refresh} />}
    {editor?.type === 'delete' && <ConfirmDelete title={'حذف ستون «' + editor.box.title + '»'} description="همه وظایف و پیوست‌های این ستون برای همیشه حذف می‌شوند."
      close={() => setEditor(undefined)} remove={async () => {
        await api('task-board/boxes/' + editor.box.id, { method: 'DELETE' }); refresh();
      }} />}
    {Number.isSafeInteger(opened) && opened > 0 && <TaskDetail key={opened} id={opened} boxes={board?.boxes ?? []} memberId={accountId}
      close={close} changed={refresh} liveChange={live.change} feedback={feedback}
      onResult={(card, verdict) => showResult(card, verdict, 'modal')} />}
  </Stack>;
}
