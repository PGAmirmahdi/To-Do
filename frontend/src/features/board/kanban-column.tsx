import { useState, type CSSProperties, type ReactNode } from 'react';
import { defaultAnimateLayoutChanges, useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AddRounded from '@mui/icons-material/AddRounded';
import MoreHorizRounded from '@mui/icons-material/MoreHorizRounded';
import AttachFileRounded from '@mui/icons-material/AttachFileRounded';
import DragIndicatorRounded from '@mui/icons-material/DragIndicatorRounded';
import { Box, Button, ButtonBase, Card, IconButton, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material';

import { Label } from 'src/components/label';
import { UserAvatar } from 'src/components/user-avatar';
import { faNumber } from 'src/lib/format';
import type { BoardDrag } from './kanban-drag';
import { TaskDecisionActions, TaskDecisionEffect, TaskStatus, type DecisionFeedback, type Verdict } from './task-decision';
import type { Task, TaskBox } from './types';
import entrance from './kanban-entrance.module.css';

export type ColumnActions = {
  open: (id: number) => void;
  edit: (box: TaskBox) => void;
  add: (box: TaskBox) => void;
  remove: (box: TaskBox) => void;
  decided: (task: Task, verdict?: Verdict) => void;
};

const columnSurface = { borderRadius: 2, border: 1, borderColor: 'divider', bgcolor: 'grey.200', p: 1.4 };
const cardSurface = { borderRadius: 1.5, minWidth: 0 };
const dropPlaceholder = {
  bgcolor: 'primary.lighter', outline: '2px dashed', outlineColor: 'primary.main', outlineOffset: '-2px', boxShadow: 'none',
};
const dragHandle = { cursor: 'grab', touchAction: 'none' };
const cardHandleSpacing = { mt: 0.7, me: 0.5 };
const cardList = { minHeight: 24 };
const projectionStrategy = () => null;
const skipSortableAnimation = () => false;
const addButton = { mt: 1.25, gap: 1 };
const cardTitle = { textAlign: 'start', display: 'block', px: 1.5, pt: 1.4, flex: 1, minWidth: 0 };

function ColumnHeading({ box, grip, menu }: { box: TaskBox; grip?: ReactNode; menu?: ReactNode }) {
  return <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minHeight: 45, mb: 1 }}>
    {grip}
    <Typography variant="subtitle1" component="h2" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>{box.title}</Typography>
    <Label>{faNumber.format(box.cards.length)}</Label>
    {menu}
  </Stack>;
}

function MemberAvatars({ people, limit, size, preview }: {
  people: TaskBox['members']; limit: number; size: number; preview?: boolean;
}) {
  return people.slice(0, limit).map((person) => {
    const avatar = <UserAvatar name={person.name} avatar_index={person.avatar_index} size={size} />;
    return preview ? <span key={person.id}>{avatar}</span> : <Tooltip key={person.id} title={person.name}><span>{avatar}</span></Tooltip>;
  });
}

function ColumnMembers({ box, preview }: { box: TaskBox; preview?: boolean }) {
  if (!box.members.length) return null;
  return <Stack direction="row" aria-label="اعضای ستون" sx={{ px: 0.5, gap: 0.45, alignItems: 'center', mb: 1.25 }}>
    <MemberAvatars people={box.members} limit={5} size={24} preview={preview} />
    {box.members.length > 5 && <Typography variant="caption" color="text.secondary">+{faNumber.format(box.members.length - 5)}</Typography>}
  </Stack>;
}

export function KanbanColumn({ box, columnIndex, canWrite, sortable, busy, actions, feedback, pointerCardDrag }: {
  box: TaskBox; canWrite: boolean; sortable: boolean; busy: boolean; actions: ColumnActions; feedback?: DecisionFeedback;
  columnIndex: number;
  pointerCardDrag: boolean;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging, isOver } = useSortable({
    id: 'box-' + box.id, data: { type: 'box', boxId: box.id },
    disabled: { draggable: !canWrite || !sortable || busy, droppable: !sortable || busy },
  });

  return <Box ref={setNodeRef} role="region" aria-label={box.title} data-box-id={box.id} data-drop-placeholder={isDragging || undefined}
    style={{ transform: CSS.Translate.toString(transform), transition, '--column-index': Math.min(columnIndex, 4) } as CSSProperties} sx={{
      ...columnSurface, width: { xs: 'min(82vw, 300px)', sm: 300 }, flexShrink: 0,
      ...(isOver && { borderColor: 'primary.light' }),
      ...(isDragging && dropPlaceholder),
    }}>
    <Box sx={{ opacity: isDragging ? 0 : 1 }}>
      <ColumnHeading box={box} grip={canWrite && sortable && <IconButton size="small"
        aria-label={'تغییر ترتیب ستون ' + box.title} ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={busy} sx={dragHandle}>
        <DragIndicatorRounded fontSize="small" />
      </IconButton>} menu={(box.can_edit || box.can_delete) && <IconButton aria-label={'تنظیمات ستون ' + box.title}
        size="small" onClick={(event) => setAnchor(event.currentTarget)}><MoreHorizRounded fontSize="small" /></IconButton>} />
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {box.can_edit && <MenuItem onClick={() => { setAnchor(null); actions.edit(box); }}>ویرایش ستون و اعضا</MenuItem>}
        {box.can_delete && <MenuItem sx={{ color: 'error.main' }} onClick={() => { setAnchor(null); actions.remove(box); }}>حذف ستون</MenuItem>}
      </Menu>
      <ColumnMembers box={box} />
      <SortableContext items={box.cards.map((card) => 'card-' + card.id)}
        strategy={pointerCardDrag ? projectionStrategy : verticalListSortingStrategy}>
        <Stack spacing={1.15} sx={cardList}>
          {box.cards.map((card, cardIndex) => <KanbanCard key={card.id} card={card} cardIndex={cardIndex} sortable={sortable} busy={busy} actions={actions} pointerCardDrag={pointerCardDrag}
            feedback={feedback?.cardId === card.id ? feedback : undefined} />)}
        </Stack>
      </SortableContext>
      {canWrite && <Button color="inherit" fullWidth disabled={busy} onClick={() => actions.add(box)} sx={addButton}>
        <AddRounded fontSize="small" />افزودن وظیفه
      </Button>}
    </Box>
  </Box>;
}

function CardContents({ card, grip, decisions, preview }: { card: Task; grip?: ReactNode; decisions?: ReactNode; preview?: boolean }) {
  const title = <>
    <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{card.title}</Typography>
    {card.description && <Typography variant="caption" color="text.secondary" sx={{
      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', my: 0.5,
    }}>{card.description}</Typography>}
  </>;
  return <>
    <Stack direction="row" sx={{ alignItems: 'flex-start' }}>
      <Box sx={cardTitle}>{title}</Box>
      {grip}
    </Stack>
    <Stack direction="row" sx={{ px: 1.5, py: 1.2, gap: 0.7, alignItems: 'center', flexWrap: 'wrap' }}>
      <TaskStatus status={card.status} preview={preview} />
      {card.is_archived && <Label>آرشیو</Label>}
      {card.decision_note && !card.decision_note.is_read && <Label color="info">یادداشت جدید</Label>}
      {card.attachment_count > 0 && <Typography component="span" variant="caption" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.35 }}>
        <AttachFileRounded sx={{ fontSize: 15 }} />{faNumber.format(card.attachment_count)}
      </Typography>}
      <Box sx={{ flex: 1 }} />
      <MemberAvatars people={card.assignees} limit={3} size={22} preview={preview} />
      {decisions}
    </Stack>
  </>;
}

function KanbanCard({ card, cardIndex, sortable, busy, actions, feedback, pointerCardDrag }: {
  card: Task; cardIndex: number; sortable: boolean; busy: boolean; actions: ColumnActions; feedback?: DecisionFeedback; pointerCardDrag: boolean;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: 'card-' + card.id, data: { type: 'card', boxId: card.box_id, cardId: card.id },
    disabled: { draggable: !card.can_reorder || !sortable || busy, droppable: !sortable || busy },
    animateLayoutChanges: pointerCardDrag ? skipSortableAnimation : defaultAnimateLayoutChanges,
  });
  return <Card ref={setNodeRef} data-card-id={card.id} data-drop-placeholder={isDragging || undefined}
    style={{ transform: CSS.Translate.toString(transform), transition, '--card-index': Math.min(cardIndex, 4) } as CSSProperties}
    sx={{ ...cardSurface, position: 'relative', ...(isDragging && dropPlaceholder) }}>
    {feedback && <TaskDecisionEffect key={feedback.id} feedback={feedback} />}
    <Box className={entrance.cardBody} sx={{ opacity: isDragging ? 0 : 1 }}>
      <ButtonBase aria-label={'مشاهدهٔ ' + card.title} data-open-task onClick={() => actions.open(card.id)} sx={{
        position: 'absolute', inset: 0, zIndex: 1, borderRadius: 'inherit',
        '&:hover': { bgcolor: 'action.hover' },
        '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
      }} />
      <CardContents card={card} grip={card.can_reorder && sortable && <IconButton size="small"
        aria-label={'جابه‌جایی ' + card.title} ref={setActivatorNodeRef} {...attributes} {...listeners} disabled={busy}
        sx={{ ...cardHandleSpacing, ...dragHandle, zIndex: 2 }}><DragIndicatorRounded fontSize="small" /></IconButton>}
        decisions={(card.can_decide && card.status === 'pending' || card.can_edit_decision_note) && <TaskDecisionActions card={card}
          compact disabled={busy || isDragging} onSaved={actions.decided} />} />
    </Box>
  </Card>;
}

const previewSurface = {
  borderColor: 'primary.light', boxShadow: '0 16px 36px rgba(18, 35, 57, 0.26)',
};

function PreviewCard({ card, lifted }: { card: Task; lifted?: boolean }) {
  return <Card sx={{ ...cardSurface, ...(lifted && previewSurface) }}>
    <CardContents card={card} preview grip={card.can_reorder && <IconButton size="small" component="span" sx={cardHandleSpacing}>
      <DragIndicatorRounded fontSize="small" />
    </IconButton>} />
  </Card>;
}

export function KanbanDragPreview({ active }: { active: BoardDrag['active'] }) {
  return <Box aria-hidden="true" data-drag-overlay={active.type}>
    {active.type === 'card' ? <PreviewCard card={active.card} lifted /> : <Box sx={{ ...columnSurface, ...previewSurface }}>
      <ColumnHeading box={active.box} grip={<IconButton size="small" component="span"><DragIndicatorRounded fontSize="small" /></IconButton>}
        menu={(active.box.can_edit || active.box.can_delete) && <IconButton size="small" component="span">
          <MoreHorizRounded fontSize="small" />
        </IconButton>} />
      <ColumnMembers box={active.box} preview />
      <Stack spacing={1.15} sx={cardList}>
        {active.box.cards.map((card) => <PreviewCard key={card.id} card={card} />)}
      </Stack>
      <Button color="inherit" fullWidth component="span" sx={addButton}><AddRounded fontSize="small" />افزودن وظیفه</Button>
    </Box>}
  </Box>;
}
