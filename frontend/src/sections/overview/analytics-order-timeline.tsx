import { Box, Card, CardHeader, Typography } from '@mui/material';

import { UserAvatar } from 'src/components/user-avatar';
import type { Status } from 'src/features/board/types';
import { timeLabel } from 'src/lib/format';

export type Activity = {
  id: number;
  event: string;
  title: string | null;
  actor: string | null;
  actor_avatar_index: number | null;
  status: Status | null;
  created_at: string | null;
};

const labels: Record<string, string> = {
  'box.created': 'ایجاد ستون', 'box.updated': 'ویرایش ستون', 'box.deleted': 'حذف ستون',
  'boxes.reordered': 'تغییر ترتیب ستون‌ها', 'cards.reordered': 'جابه‌جایی کارت‌ها', 'card.created': 'ایجاد وظیفه',
  'card.updated': 'ویرایش وظیفه', 'card.archived': 'آرشیو وظیفه', 'card.restored': 'بازیابی وظیفه',
  'card.decided': 'ثبت نتیجهٔ وظیفه', 'card.reopened': 'بازگشایی وظیفه', 'card.deleted': 'حذف وظیفه',
  'card.attachments.updated': 'تغییر پیوست‌های وظیفه',
  'card.decision-note.updated': 'ویرایش یادداشت نتیجه',
};

const results = {
  done: { label: 'انجام وظیفه', color: 'success.main' },
  canceled: { label: 'لغو وظیفه', color: 'error.main' },
};

export function AnalyticsOrderTimeline({ list }: { list: Activity[] }) {
  return (
    <Card component="section" aria-label="خط زمانی فعالیت‌ها" sx={{ height: 1 }}>
      <CardHeader title={<Typography component="h2" variant="h6">خط زمانی فعالیت‌ها</Typography>} />
      {list.length ? (
        <Box component="ol" role="list" sx={{ listStyle: 'none', m: 0, px: { xs: 2, sm: 3 }, pt: 1, pb: 1.5 }}>
          {list.map((item) => <ActivityRow key={item.id} item={item} />)}
        </Box>
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ p: 3 }}>هنوز فعالیتی ثبت نشده است.</Typography>
      )}
    </Card>
  );
}

function ActivityRow({ item }: { item: Activity }) {
  const result = item.event === 'card.decided' && (item.status === 'done' || item.status === 'canceled')
    ? results[item.status]
    : undefined;
  const label = result?.label ?? labels[item.event] ?? item.event;

  return (
    <Box component="li" sx={{
      position: 'relative',
      display: 'grid',
      gridTemplateColumns: { xs: '40px minmax(0, 1fr)', sm: '40px minmax(0, 1fr) max-content' },
      gridTemplateAreas: { xs: '"avatar activity" "avatar time"', sm: '"avatar activity time"' },
      alignItems: 'start',
      columnGap: { xs: 1.25, sm: 1.75 },
      rowGap: 0.25,
      py: 1.5,
      '&:not(:last-child)::before': {
        content: '""',
        position: 'absolute',
        insetInlineStart: '19px',
        insetBlock: '32px -32px',
        width: 2,
        bgcolor: 'divider',
      },
    }}>
      <Box sx={{ gridArea: 'avatar', position: 'relative', width: 40 }} aria-hidden="true">
        <UserAvatar name={item.actor ?? ''} avatar_index={item.actor_avatar_index ?? null} size={40} />
        <Box sx={{
          position: 'absolute',
          insetInlineEnd: -1,
          insetBlockEnd: -1,
          width: 12,
          height: 12,
          border: 2,
          borderColor: 'background.paper',
          borderRadius: '50%',
          bgcolor: result?.color ?? 'primary.main',
        }} />
      </Box>
      <Box sx={{ gridArea: 'activity', minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="subtitle2">
          {label}
          {item.title && <Box component="span" sx={{ fontWeight: 'regular' }}> · {item.title}</Box>}
        </Typography>
        <Typography variant="body2" color="text.secondary">{item.actor ?? 'کاربر حذف‌شده'}</Typography>
      </Box>
      {item.created_at && (
        <Typography component="time" dateTime={item.created_at} variant="caption" color="text.secondary"
          sx={{ gridArea: 'time', mt: { sm: 0.25 } }}>
          {timeLabel.format(new Date(item.created_at))}
        </Typography>
      )}
    </Box>
  );
}
