import { useEffect, useState, type FormEvent } from 'react';
import { Alert, Box, Chip, CircularProgress, Dialog, DialogContent, DialogTitle, Divider, Menu, MenuItem, Stack, TextField, Typography } from '@mui/material';
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined';
import CloseRounded from '@mui/icons-material/CloseRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import DriveFileMoveOutlined from '@mui/icons-material/DriveFileMoveOutlined';
import EditOutlined from '@mui/icons-material/EditOutlined';
import MarkEmailReadOutlined from '@mui/icons-material/MarkEmailReadOutlined';
import SaveRounded from '@mui/icons-material/SaveRounded';
import UnarchiveOutlined from '@mui/icons-material/UnarchiveOutlined';

import { Label } from 'src/components/label';
import { UserAvatar } from 'src/components/user-avatar';
import { api, post } from 'src/lib/api';
import { errorMessage, faNumber, timeLabel } from 'src/lib/format';
import type { BoardChange } from 'src/lib/use-live-board';
import { useResource } from 'src/lib/use-resource';
import { ConfirmDelete } from './board-dialogs';
import { PersonPicker } from './person-picker';
import { TaskAttachments } from './task-attachments';
import { TaskDecisionActions, TaskDecisionEffect, TaskStatus, type DecisionFeedback, type Verdict } from './task-decision';
import { TaskIconAction } from './task-icon-action';
import type { Person, Task, TaskBox } from './types';

type Props = {
  id: number;
  boxes: TaskBox[];
  memberId: number;
  close: () => void;
  changed: () => void;
  liveChange?: BoardChange;
  feedback?: DecisionFeedback;
  onResult: (card: Task, verdict: Verdict) => void;
};

type DetailedTask = Task & { box: { title: string } };

export function TaskDetail({ id, boxes, memberId, close, changed, liveChange, feedback, onResult }: Props) {
  const { data, pending, error, refresh } = useResource<{ data: DetailedTask }>('task-board/cards/' + id, 15_000);
  const [saved, setSaved] = useState<{ base: DetailedTask; task: DetailedTask }>();
  const fetched = data?.data;
  const card = saved?.base === fetched ? saved?.task : fetched;

  useEffect(() => {
    if (liveChange && (liveChange.card_id === id || liveChange.card_id === null)) refresh();
  }, [liveChange, id, refresh]);

  return <Dialog open onClose={close} fullWidth maxWidth="sm" aria-labelledby="task-detail-title"
    slotProps={{ paper: { sx: { position: 'relative' } } }}>
    {feedback?.cardId === id && feedback.source !== 'card' && <TaskDecisionEffect key={feedback.id} feedback={feedback} />}
    <DialogTitle component="div" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
      <Typography id="task-detail-title" component="h2" variant="h6" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {card?.title ?? 'جزئیات وظیفه'}
      </Typography>
      <TaskIconAction label="بستن" onClick={close}><CloseRounded /></TaskIconAction>
    </DialogTitle>
    {pending && <DialogContent><CircularProgress size={24} /></DialogContent>}
    {error && <DialogContent><Alert severity="error">{error}</Alert></DialogContent>}
    {card && <TaskDetailContents key={card.id} card={card} boxes={boxes} memberId={memberId} close={close}
      changed={() => { changed(); refresh(); }}
      onDecision={(updated, verdict) => {
        if (fetched) setSaved({ base: fetched, task: { ...card, ...updated } });
        if (verdict) onResult(updated, verdict);
        changed();
        refresh();
      }} />}
  </Dialog>;
}

function TaskDetailContents({ card, boxes, memberId, close, changed, onDecision }: {
  card: DetailedTask;
  boxes: TaskBox[];
  memberId: number;
  close: () => void;
  changed: () => void;
  onDecision: (card: Task, verdict?: Verdict) => void;
}) {
  const path = 'task-board/cards/' + card.id;
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? '');
  const [people, setPeople] = useState<Person[]>(card.assignees);
  const [remove, setRemove] = useState<number | 'task'>();
  const [destinationMenu, setDestinationMenu] = useState<HTMLElement | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const box = boxes.find(({ id }) => id === card.box_id);
  const destinations = boxes.filter((other) => other.id !== card.box_id && other.members.some(({ id }) => id === memberId));

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try { await action(); changed(); }
    catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      await api(path, { method: 'PATCH', data: { title, description, assignee_ids: people.map(({ id }) => id) } });
      setEditing(false);
    });
  }

  function startEditing() {
    setTitle(card.title);
    setDescription(card.description ?? '');
    setPeople(card.assignees);
    setEditing(true);
  }

  return <>
    <DialogContent>
      <Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <TaskStatus status={card.status} />
          {card.is_archived && <Label color="default">آرشیوشده</Label>}
          <Typography variant="caption" color="text.secondary">{card.box.title} · وظیفه {faNumber.format(card.id)}</Typography>
        </Stack>
        <Stack direction="row" aria-label="اقدام‌های وظیفه" sx={{
          flexWrap: 'wrap', gap: 0.65, alignItems: 'center', py: 0.7, px: 0.85, borderRadius: 1.5, bgcolor: 'background.neutral',
        }}>
          {card.can_edit && !editing && <TaskIconAction label="ویرایش" disabled={busy} onClick={startEditing}><EditOutlined fontSize="small" /></TaskIconAction>}
          {card.can_reorder && destinations.length > 0 && <TaskIconAction label="انتقال به ستون" disabled={busy}
            aria-haspopup="menu" aria-expanded={!!destinationMenu} onClick={(event) => setDestinationMenu(event.currentTarget)}>
            <DriveFileMoveOutlined fontSize="small" />
          </TaskIconAction>}
          <Menu anchorEl={destinationMenu} open={!!destinationMenu} onClose={() => setDestinationMenu(null)}>
            {destinations.map((destination) => <MenuItem key={destination.id} onClick={() => {
              setDestinationMenu(null);
              void run(() => post('task-board/cards/reorder', { cards: [{ id: card.id, box_id: destination.id, sort_order: 1 }] }));
            }}>{destination.title}</MenuItem>)}
          </Menu>
          {card.can_archive && !card.is_archived && <TaskIconAction label="آرشیو" disabled={busy}
            onClick={() => void run(() => post(path + '/archive'))}><ArchiveOutlined fontSize="small" /></TaskIconAction>}
          {card.can_edit && card.is_archived && <TaskIconAction label="بازیابی" disabled={busy}
            onClick={() => void run(() => post(path + '/restore'))}><UnarchiveOutlined fontSize="small" /></TaskIconAction>}
          {card.can_edit && <TaskIconAction label="حذف وظیفه" disabled={busy} color="error" onClick={() => setRemove('task')}>
            <DeleteOutlineRounded fontSize="small" />
          </TaskIconAction>}
        </Stack>
        {editing ? <Stack component="form" spacing={2} onSubmit={save}>
          <TextField label="عنوان وظیفه" value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus
            slotProps={{ htmlInput: { maxLength: 180 } }} />
          <TextField label="توضیحات" value={description} onChange={(event) => setDescription(event.target.value)} multiline minRows={3}
            slotProps={{ htmlInput: { maxLength: 2000 } }} />
          <PersonPicker label="مسئولان" selected={people} onChange={setPeople} options={box?.members ?? card.assignees} />
          <Stack direction="row" sx={{ gap: 0.5 }}>
            <TaskIconAction label="ذخیرهٔ تغییرات" type="submit" disabled={busy} color="primary"><SaveRounded fontSize="small" /></TaskIconAction>
            <TaskIconAction label="انصراف از ویرایش" type="button" onClick={() => setEditing(false)} disabled={busy}><CloseRounded fontSize="small" /></TaskIconAction>
          </Stack>
        </Stack> : <>
          {card.description && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{card.description}</Typography>}
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Typography variant="subtitle2">مسئولان</Typography>
            {card.assignees.map((person) => <Chip key={person.id} size="small" label={person.name}
              avatar={<UserAvatar name={person.name} avatar_index={person.avatar_index} size={18} />} />)}
            {!card.assignees.length && <Typography variant="body2" color="text.secondary">تعیین نشده</Typography>}
          </Stack>
          {card.creator && <Typography variant="caption" color="text.secondary">سازنده {card.creator.name} · {timeLabel.format(new Date(card.created_at))}</Typography>}
        </>}
        {card.decision_note && <Alert severity={card.decision_note.decision === 'done' ? 'success' : 'warning'}
          action={!card.decision_note.is_read && <TaskIconAction label="علامت زدن یادداشت به‌عنوان خوانده‌شده" disabled={busy}
            onClick={() => void run(() => post(path + '/decision-note/' + card.decision_note?.id + '/read'))}><MarkEmailReadOutlined fontSize="small" /></TaskIconAction>}>
          <Box sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {card.decision_note.author_name && <strong>{card.decision_note.author_name} · </strong>}{card.decision_note.text}
          </Box>
        </Alert>}
        {card.decided_by && card.decided_at && <Typography variant="caption" color="text.secondary">
          نتیجه توسط {card.decided_by.name} · {timeLabel.format(new Date(card.decided_at))}
        </Typography>}
        {(card.can_decide || card.can_edit_decision_note) && <TaskDecisionActions key={card.status} card={card} disabled={busy} onSaved={onDecision} />}
        <Divider />
        <TaskAttachments files={card.attachments} editable={card.can_edit} busy={busy} onRemove={setRemove} onUpload={(files) => {
          const data = new FormData();
          files.forEach((file) => data.append('files[]', file));
          void run(() => post(path + '/attachments', data));
        }} />
      </Stack>
    </DialogContent>
    {remove && <ConfirmDelete title={remove === 'task' ? 'حذف وظیفه' : 'حذف پیوست'} description="این مورد برای همیشه حذف می‌شود."
      close={() => setRemove(undefined)} remove={async () => {
        await api(remove === 'task' ? path : path + '/attachments/' + remove, { method: 'DELETE' });
        setRemove(undefined);
        changed();
        if (remove === 'task') close();
      }} />}
  </>;
}
