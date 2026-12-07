import { useRef, useState } from 'react';
import { Alert, Box, Chip, Popover, Stack, TextField, Tooltip, Typography } from '@mui/material';
import CheckRounded from '@mui/icons-material/CheckRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import EditNoteRounded from '@mui/icons-material/EditNoteRounded';
import RestartAltRounded from '@mui/icons-material/RestartAltRounded';
import SaveRounded from '@mui/icons-material/SaveRounded';

import { Label } from 'src/components/label';
import { api, post } from 'src/lib/api';
import { errorMessage } from 'src/lib/format';
import { TaskIconAction } from './task-icon-action';
import { statuses, type Status, type Task } from './types';
import styles from './task-decision.module.css';

export type Verdict = Exclude<Status, 'pending'>;
export type DecisionFeedback = { id: string; cardId: number; status: Verdict; source: 'card' | 'modal' | 'reverb' };
type EditorMode = Verdict | 'note';

const verdicts = {
  done: { Icon: CheckRounded, color: 'success', label: 'انجام‌شده' },
  canceled: { Icon: CloseRounded, color: 'error', label: 'لغوشده' },
} as const;

export function TaskStatus({ status, preview = false }: { status: Status; preview?: boolean }) {
  if (status === 'pending') return <Label color="warning">{statuses.pending}</Label>;
  const { Icon, color, label } = verdicts[status];
  const mark = <Chip aria-label={label} size="small" color={color} variant="outlined" label={<Icon fontSize="small" />}
    sx={{ '& .MuiChip-label': { px: 0.65, display: 'flex', alignItems: 'center' } }} />;
  return preview ? mark : <Tooltip title={label}>{mark}</Tooltip>;
}

export function TaskDecisionEffect({ feedback }: { feedback: DecisionFeedback }) {
  const { Icon } = verdicts[feedback.status];
  return <div key={feedback.id} className={styles.effect} data-decision-effect={feedback.status} aria-hidden="true">
    <span className={styles.stamp}><Icon /></span>
  </div>;
}

export function TaskDecisionActions({ card, compact, disabled, onSaved }: {
  card: Task;
  compact?: boolean;
  disabled?: boolean;
  onSaved: (updated: Task, verdict?: Verdict) => void;
}) {
  const [editor, setEditor] = useState<EditorMode>();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<{ base: Task; task: Task }>();
  const saving = useRef(false);
  const toolbar = useRef<HTMLDivElement>(null);
  const task = local?.base === card ? local.task : card;
  const path = 'task-board/cards/' + task.id;

  function choose(mode: EditorMode) {
    setError('');
    setNote(mode === 'note' ? task.decision_note?.text ?? '' : '');
    setEditor(mode);
  }

  async function submit(action: EditorMode | 'pending') {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const { data } = action === 'note'
        ? await api<{ data: Task }>(path + '/decision-note', { method: 'PATCH', data: { note: note.trim() } })
        : action === 'pending'
          ? await post<{ data: Task }>(path + '/reopen')
          : await post<{ data: Task }>(path + '/decision', { decision: action, note: note.trim() || null });

      setLocal({ base: card, task: data });
      setEditor(undefined);
      onSaved(data, action === 'done' || action === 'canceled' ? action : undefined);
    } catch (reason) { setError(errorMessage(reason)); }
    finally { saving.current = false; setBusy(false); }
  }

  const form = editor && <Stack component="form" spacing={1.25} onSubmit={(event) => {
    event.preventDefault();
    void submit(editor);
  }}>
    {compact && <Typography variant="subtitle2">{editor === 'note' ? 'ویرایش یادداشت نتیجه' : verdicts[editor].label}</Typography>}
    <TextField autoFocus fullWidth multiline minRows={2} label="یادداشت نتیجه" value={note}
      onChange={(event) => setNote(event.target.value)} required={editor === 'note'}
      slotProps={{ htmlInput: { maxLength: 2000 } }} />
    {error && <Alert severity="error">{error}</Alert>}
    <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5 }}>
      <TaskIconAction type="submit" label={editor === 'note' ? 'ذخیرهٔ یادداشت' : 'ثبت نتیجه'}
        color={editor === 'note' ? 'primary' : verdicts[editor].color}
        disabled={busy || (editor === 'note' && !note.trim())} sx={{ bgcolor: 'action.hover' }}>
        <SaveRounded fontSize="small" />
      </TaskIconAction>
      <TaskIconAction type="button" label="انصراف" disabled={busy} onClick={() => setEditor(undefined)}><CloseRounded fontSize="small" /></TaskIconAction>
    </Stack>
  </Stack>;

  return <Box ref={toolbar} sx={compact ? { position: 'relative', zIndex: 2, flexShrink: 0 } : undefined}>
    <Stack direction="row" sx={{ alignItems: 'center', gap: 0.4 }}>
      {task.can_decide && task.status === 'pending' && (['done', 'canceled'] as const).map((verdict) => {
        const { Icon, color, label } = verdicts[verdict];
        return <TaskIconAction key={verdict} label={label} color={color} disabled={disabled || busy}
          aria-expanded={editor === verdict} onClick={() => choose(verdict)} sx={{ bgcolor: color + '.lighter' }}>
          <Icon fontSize="small" />
        </TaskIconAction>;
      })}
      {task.can_edit_decision_note && <TaskIconAction color="primary" label={task.decision_note ? 'ویرایش یادداشت نتیجه' : 'افزودن یادداشت نتیجه'}
        disabled={disabled || busy} onClick={() => choose('note')}><EditNoteRounded fontSize="small" /></TaskIconAction>}
      {!compact && task.can_decide && task.status !== 'pending' && <TaskIconAction label="بازگشایی" disabled={disabled || busy}
        onClick={() => void submit('pending')}><RestartAltRounded fontSize="small" /></TaskIconAction>}
    </Stack>
    {compact ? <Popover open={!!editor} anchorEl={() => toolbar.current} onClose={busy ? undefined : () => setEditor(undefined)}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }} transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      slotProps={{ paper: { sx: { mt: 0.75, p: 2, width: 290, maxWidth: 'calc(100vw - 32px)' } } }}>
      {form}
    </Popover> : <>
      {form && <Box sx={{ mt: 1.5 }}>{form}</Box>}
      {!editor && error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
    </>}
  </Box>;
}
