import { useState } from 'react';
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AddRounded from '@mui/icons-material/AddRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import AttachFileRounded from '@mui/icons-material/AttachFileRounded';
import DragIndicatorRounded from '@mui/icons-material/DragIndicatorRounded';
import { Avatar, Box, Button, ButtonBase, Card, IconButton, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material';

import { Label } from 'src/components/label';
import { faNumber } from 'src/lib/format';
import { statusColors, statuses, type Task, type TaskBox } from './types';

export type ColumnActions = {
  open: (id: number) => void;
  edit: (box: TaskBox) => void;
  add: (box: TaskBox) => void;
  remove: (box: TaskBox) => void;
};

export function KanbanColumn({ box, canWrite, sorted, busy, actions }: {
  box: TaskBox; canWrite: boolean; sorted: boolean; busy: boolean; actions: ColumnActions;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver } = useSortable({
    id: 'box-' + box.id, data: { type: 'box', boxId: box.id },
    disabled: { draggable: !canWrite || !sorted || busy, droppable: !sorted || busy },
  });

  return <Box ref={setNodeRef} role="region" aria-label={box.title} sx={{
    width: { xs: 'min(82vw, 300px)', sm: 300 }, flexShrink: 0, borderRadius: 2,
    border: 1, borderColor: isOver ? 'primary.light' : 'divider', bgcolor: 'grey.200', p: 1.4,
    opacity: isDragging ? 0.65 : 1, position: 'relative', zIndex: isDragging ? 2 : 0,
  }} style={{ transform: CSS.Translate.toString(transform), transition }}>
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minHeight: 45, mb: 1 }}>
      {canWrite && sorted && <IconButton size="small" aria-label={'تغییر ترتیب ستون ' + box.title} ref={setActivatorNodeRef}
        {...attributes} {...listeners} disabled={busy} sx={{ cursor: 'grab', touchAction: 'none' }}><DragIndicatorRounded fontSize="small" /></IconButton>}
      <Typography variant="subtitle1" component="h2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{box.title}</Typography>
      <Label>{faNumber.format(box.cards.length)}</Label>
      {(box.can_edit || box.can_delete) && <IconButton aria-label={'تنظیمات ستون ' + box.title} size="small"
        onClick={(event) => setAnchor(event.currentTarget)}><MoreHorizRounded fontSize="small" /></IconButton>}
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {box.can_edit && <MenuItem onClick={() => { setAnchor(null); actions.edit(box); }}>ویرایش ستون و اعضا</MenuItem>}
        {box.can_delete && <MenuItem sx={{ color: 'error.main' }} onClick={() => { setAnchor(null); actions.remove(box); }}>حذف ستون</MenuItem>}
      </Menu>
    </Stack>
    {box.members.length > 0 && <Stack direction="row" aria-label="اعضای ستون" sx={{ px: 0.5, gap: 0.45, alignItems: 'center', mb: 1.25 }}>
      {box.members.slice(0, 5).map((member) => <Tooltip key={member.id} title={member.name}>
        <Avatar sx={{ width: 24, height: 24, fontSize: 12, bgcolor: 'primary.lighter', color: 'primary.dark' }}>{member.name[0]}</Avatar>
      </Tooltip>)}
      {box.members.length > 5 && <Typography variant="caption" color="text.secondary">+{faNumber.format(box.members.length - 5)}</Typography>}
    </Stack>}
    <SortableContext items={box.cards.map((card) => 'card-' + card.id)} strategy={verticalListSortingStrategy}>
      <Stack spacing={1.15} sx={{ minHeight: 24 }}>
        {box.cards.map((card) => <KanbanCard key={card.id} card={card} sorted={sorted} busy={busy} open={actions.open} />)}
      </Stack>
    </SortableContext>
    {canWrite && <Button color="inherit" fullWidth disabled={busy} onClick={() => actions.add(box)} sx={{ mt: 1.25, gap: 1 }}>
      <AddRounded fontSize="small" />افزودن وظیفه
    </Button>}
  </Box>;
}

function KanbanCard({ card, sorted, busy, open }: { card: Task; sorted: boolean; busy: boolean; open: (id: number) => void }) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: 'card-' + card.id, data: { type: 'card', boxId: card.box_id, cardId: card.id },
    disabled: { draggable: !card.can_reorder || !sorted || busy, droppable: !sorted || busy },
  });
  return <Card ref={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }}
    sx={{ borderRadius: 1.5, minWidth: 0, opacity: isDragging ? 0.65 : 1, position: 'relative', zIndex: isDragging ? 3 : 0 }}>
    <Stack direction="row" sx={{ alignItems: 'flex-start' }}>
      <ButtonBase onClick={() => open(card.id)} sx={{ textAlign: 'start', display: 'block', px: 1.5, pt: 1.4, flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{card.title}</Typography>
        {card.description && <Typography variant="caption" color="text.secondary" sx={{
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', my: 0.5,
        }}>{card.description}</Typography>}
      </ButtonBase>
      {card.can_reorder && sorted && <IconButton size="small" aria-label={'جابه‌جایی ' + card.title}
        ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={busy} sx={{ mt: 0.7, me: 0.5, touchAction: 'none', cursor: 'grab' }}>
        <DragIndicatorRounded fontSize="small" />
      </IconButton>}
    </Stack>
    <Stack direction="row" sx={{ px: 1.5, py: 1.2, gap: 0.7, alignItems: 'center', flexWrap: 'wrap' }}>
      <Label color={statusColors[card.status]}>{statuses[card.status]}</Label>
      {card.is_archived && <Label>آرشیو</Label>}
      {card.decision_note && !card.decision_note.is_read && <Label color="info">یادداشت جدید</Label>}
      {card.attachment_count > 0 && <Typography component="span" variant="caption" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.35 }}>
        <AttachFileRounded sx={{ fontSize: 15 }} />{faNumber.format(card.attachment_count)}
      </Typography>}
      <Box sx={{ flex: 1 }} />
      {card.assignees.slice(0, 3).map((person) => <Tooltip key={person.id} title={person.name}>
        <Avatar sx={{ width: 22, height: 22, fontSize: 11, bgcolor: 'primary.lighter', color: 'primary.dark' }}>{person.name[0]}</Avatar>
      </Tooltip>)}
    </Stack>
  </Card>;
}
