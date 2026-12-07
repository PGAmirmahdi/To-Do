import { useState, type FormEvent } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import { api } from 'src/lib/api';
import { errorMessage } from 'src/lib/format';
import { PersonPicker } from './person-picker';
import type { Person, TaskBox } from './types';

type DialogProps = { close: () => void; changed: () => void };

export function BoxEditor({ box, close, changed }: DialogProps & { box?: TaskBox }) {
  const [title, setTitle] = useState(box?.title ?? '');
  const [people, setPeople] = useState<Person[]>(box?.members ?? []);
  return <Editor title={box ? 'ویرایش ستون' : 'ستون جدید'} close={close} changed={changed}
    save={() => api(box ? 'task-board/boxes/' + box.id : 'task-board/boxes', {
      method: box ? 'PATCH' : 'POST', data: { title, user_ids: people.map(({ id }) => id) },
    })}>
    <TextField label="عنوان ستون" value={title} onChange={(event) => setTitle(event.target.value)} fullWidth required autoFocus
      slotProps={{ htmlInput: { maxLength: 120 } }} />
    <PersonPicker label="اعضای ستون" selected={people} onChange={setPeople} />
  </Editor>;
}

export function NewTaskEditor({ box, close, changed }: DialogProps & { box: TaskBox }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [people, setPeople] = useState<Person[]>(box.members);
  return <Editor title="وظیفه جدید" close={close} changed={changed}
    save={() => api('task-board/boxes/' + box.id + '/cards', {
      method: 'POST', data: { title, description, assignee_ids: people.map(({ id }) => id) },
    })}>
    <TextField label="عنوان وظیفه" value={title} onChange={(event) => setTitle(event.target.value)} fullWidth required autoFocus
      slotProps={{ htmlInput: { maxLength: 180 } }} />
    <TextField label="توضیحات" value={description} onChange={(event) => setDescription(event.target.value)} multiline minRows={3} fullWidth
      slotProps={{ htmlInput: { maxLength: 2000 } }} />
    <PersonPicker label="مسئولان" selected={people} onChange={setPeople} options={box.members} />
    {!box.members.length && <Alert severity="info">برای ساخت وظیفه ابتدا عضوی به این ستون اضافه کنید.</Alert>}
  </Editor>;
}

export function Editor({ title, close, changed, save, children }: DialogProps & {
  title: string; save: () => Promise<unknown>; children: React.ReactNode;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try { await save(); changed(); close(); }
    catch (reason) { setError(errorMessage(reason)); }
    finally { setSaving(false); }
  }
  return <Dialog open onClose={saving ? undefined : close} fullWidth maxWidth="sm">
    <form onSubmit={submit}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent><Stack spacing={2} sx={{ pt: 1 }}>
        {error && <Alert severity="error">{error}</Alert>}{children}
      </Stack></DialogContent>
      <DialogActions><Button onClick={close} disabled={saving}>انصراف</Button><Button type="submit" variant="contained" disabled={saving}>ذخیره</Button></DialogActions>
    </form>
  </Dialog>;
}

export function ConfirmDelete({ title, description, close, remove }: {
  title: string; description: string; close: () => void; remove: () => Promise<void>;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return <Dialog open onClose={busy ? undefined : close} fullWidth maxWidth="xs">
    <DialogTitle>{title}</DialogTitle>
    <DialogContent>{description}{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}</DialogContent>
    <DialogActions><Button onClick={close} disabled={busy}>انصراف</Button>
      <Button color="error" variant="contained" disabled={busy} onClick={async () => {
        setBusy(true);
        try { await remove(); close(); }
        catch (reason) { setError(errorMessage(reason)); }
        finally { setBusy(false); }
      }}>حذف</Button>
    </DialogActions>
  </Dialog>;
}
