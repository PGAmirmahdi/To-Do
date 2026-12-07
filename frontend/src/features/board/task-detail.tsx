import { useState, type FormEvent } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, MenuItem, Stack, TextField, Typography } from '@mui/material';
import AttachFileRounded from '@mui/icons-material/AttachFileRounded';

import { Label } from 'src/components/label';
import { api, post } from 'src/lib/api';
import { errorMessage, faNumber, timeLabel } from 'src/lib/format';
import { useResource } from 'src/lib/use-resource';
import { ConfirmDelete } from './board-dialogs';
import { PersonPicker } from './person-picker';
import { statusColors, statuses, type Person, type Task, type TaskBox } from './types';

type Props = { id: number; boxes: TaskBox[]; memberId: number; close: () => void; changed: () => void };

export function TaskDetail({ id, boxes, memberId, close, changed }: Props) {
  const { data, pending, error, refresh } = useResource<{ data: Task & { box: { title: string } } }>('task-board/cards/' + id);
  const card = data?.data;
  return <Dialog open onClose={close} fullWidth maxWidth="sm">
    <DialogTitle>{card?.title ?? 'جزئیات وظیفه'}</DialogTitle>
    {pending && <DialogContent><CircularProgress size={24} /></DialogContent>}
    {error && <DialogContent><Alert severity="error">{error}</Alert></DialogContent>}
    {card && <TaskDetailContents key={card.id} card={card} boxes={boxes} memberId={memberId} close={close}
      changed={() => { changed(); refresh(); }} />}
  </Dialog>;
}

function TaskDetailContents({ card, boxes, memberId, close, changed }: Omit<Props, 'id'> & {
  card: Task & { box: { title: string } };
}) {
  const path = 'task-board/cards/' + card.id;
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? '');
  const [people, setPeople] = useState<Person[]>(card.assignees);
  const [decision, setDecision] = useState<'done' | 'canceled' | ''>('');
  const [note, setNote] = useState('');
  const [remove, setRemove] = useState<number | 'task'>();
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

  return <>
    <DialogContent>
      <Stack spacing={2}>
        {error && <Alert severity="error">{error}</Alert>}
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Label color={statusColors[card.status]}>{statuses[card.status]}</Label>
          {card.is_archived && <Label color="default">آرشیوشده</Label>}
          <Typography variant="caption" color="text.secondary">{card.box.title} · وظیفه {faNumber.format(card.id)}</Typography>
        </Stack>
        {editing ? <Stack component="form" spacing={2} onSubmit={save}>
          <TextField label="عنوان وظیفه" value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus
            slotProps={{ htmlInput: { maxLength: 180 } }} />
          <TextField label="توضیحات" value={description} onChange={(event) => setDescription(event.target.value)} multiline minRows={3}
            slotProps={{ htmlInput: { maxLength: 2000 } }} />
          <PersonPicker label="مسئولان" selected={people} onChange={setPeople} options={box?.members ?? card.assignees} />
          <Stack direction="row" sx={{ gap: 1 }}><Button type="submit" variant="contained" disabled={busy}>ذخیره تغییرات</Button>
            <Button onClick={() => setEditing(false)} disabled={busy}>انصراف</Button></Stack>
        </Stack> : <>
          {card.description && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{card.description}</Typography>}
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
            <Typography variant="subtitle2">مسئولان</Typography>
            {card.assignees.map((person) => <Chip key={person.id} size="small" label={person.name} />)}
            {card.assignees.length === 0 && <Typography variant="body2" color="text.secondary">تعیین نشده</Typography>}
          </Stack>
          {card.creator && <Typography variant="caption" color="text.secondary">سازنده {card.creator.name} · {timeLabel.format(new Date(card.created_at))}</Typography>}
        </>}
        {card.decision_note && <Alert severity={card.decision_note.decision === 'done' ? 'success' : 'warning'}
          action={!card.decision_note.is_read && <Button size="small" onClick={() => void run(() => post(path + '/decision-note/' + card.decision_note?.id + '/read'))}>خواندم</Button>}>
          {card.decision_note.author_name && <strong>{card.decision_note.author_name} · </strong>}{card.decision_note.text}
        </Alert>}
        {card.decided_by && card.decided_at && <Typography variant="caption" color="text.secondary">نتیجه توسط {card.decided_by.name} · {timeLabel.format(new Date(card.decided_at))}</Typography>}
        {card.can_decide && card.status === 'pending' && <Stack spacing={1.5}>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            <Button color="success" variant={decision === 'done' ? 'contained' : 'outlined'} onClick={() => setDecision('done')}>انجام‌شده</Button>
            <Button color="error" variant={decision === 'canceled' ? 'contained' : 'outlined'} onClick={() => setDecision('canceled')}>لغوشده</Button>
          </Stack>
          {decision && <><TextField label="یادداشت نتیجه" multiline minRows={2} value={note} onChange={(event) => setNote(event.target.value)}
            slotProps={{ htmlInput: { maxLength: 2000 } }} />
            <Button sx={{ alignSelf: 'start' }} variant="contained" disabled={busy} onClick={() => void run(async () => {
              await post(path + '/decision', { decision, note }); setDecision(''); setNote('');
            })}>ثبت نتیجه</Button></>}
        </Stack>}
        {card.can_reorder && destinations.length > 0 && <TextField select label="انتقال به ستون" value="" disabled={busy} onChange={(event) => {
          const destination = destinations.find(({ id }) => id === Number(event.target.value));
          if (destination) void run(() => post('task-board/cards/reorder', { cards: [{ id: card.id, box_id: destination.id, sort_order: 1 }] }));
        }}>
          {destinations.map(({ id, title: name }) => <MenuItem key={id} value={id}>{name}</MenuItem>)}
        </TextField>}
        <Divider />
        <Stack spacing={1}>
          <Typography variant="subtitle2">پیوست‌ها</Typography>
          {card.attachments.length === 0 && <Typography variant="body2" color="text.secondary">پیوستی ثبت نشده است.</Typography>}
          {card.attachments.map((file) => <Stack key={file.id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
            <Button component="a" href={file.url} size="small" sx={{ overflowWrap: 'anywhere' }}>{file.name}</Button>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
              <Typography variant="caption" color="text.secondary">{faNumber.format(Math.ceil(file.size / 1024))} کیلوبایت</Typography>
              {card.can_edit && <Button color="error" size="small" onClick={() => setRemove(file.id)}>حذف</Button>}
            </Stack>
          </Stack>)}
          {card.can_edit && <Button component="label" color="inherit" variant="outlined" disabled={busy} sx={{ alignSelf: 'start', gap: 1 }}>
            <AttachFileRounded fontSize="small" />افزودن پیوست
            <Box component="input" type="file" multiple sx={{ display: 'none' }} accept=".jpg,.jpeg,.png,.webp,.gif,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.zip,.rar"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = '';
                if (files.length > 0) {
                  const data = new FormData();
                  files.forEach((file) => data.append('files[]', file));
                  void run(() => post(path + '/attachments', data));
                }
              }} />
          </Button>}
        </Stack>
      </Stack>
    </DialogContent>
    <DialogActions sx={{ flexWrap: 'wrap' }}>
      <Button onClick={close}>بستن</Button>
      {card.can_edit && !editing && <Button disabled={busy} onClick={() => {
        setTitle(card.title); setDescription(card.description ?? ''); setPeople(card.assignees); setEditing(true);
      }}>ویرایش</Button>}
      {card.can_decide && card.status !== 'pending' && <Button disabled={busy} onClick={() => void run(() => post(path + '/reopen'))}>بازگشایی</Button>}
      {card.can_archive && <Button disabled={busy} onClick={() => void run(() => post(path + '/archive'))}>آرشیو</Button>}
      {card.can_edit && card.is_archived && <Button disabled={busy} onClick={() => void run(() => post(path + '/restore'))}>بازیابی</Button>}
      {card.can_edit && <Button disabled={busy} color="error" onClick={() => setRemove('task')}>حذف وظیفه</Button>}
    </DialogActions>
    {remove && <ConfirmDelete title={remove === 'task' ? 'حذف وظیفه' : 'حذف پیوست'} description="این مورد برای همیشه حذف می‌شود."
      close={() => setRemove(undefined)} remove={async () => {
        await api(remove === 'task' ? path : path + '/attachments/' + remove, { method: 'DELETE' });
        changed();
        if (remove === 'task') close();
      }} />}
  </>;
}
