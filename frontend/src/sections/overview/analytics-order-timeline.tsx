import { Box, Card, CardHeader, Stack, Typography } from '@mui/material';
import { timeLabel } from 'src/lib/format';

export type Activity = { id: number; event: string; title: string; actor: string | null; created_at: string };

const labels: Record<string, string> = {
  'box.created': 'ایجاد ستون', 'box.updated': 'ویرایش ستون', 'box.deleted': 'حذف ستون',
  'boxes.reordered': 'تغییر ترتیب ستون‌ها', 'cards.reordered': 'جابه‌جایی کارت‌ها', 'card.created': 'ایجاد وظیفه',
  'card.updated': 'ویرایش وظیفه', 'card.archived': 'آرشیو وظیفه', 'card.restored': 'بازیابی وظیفه',
  'card.decided': 'ثبت نتیجه وظیفه', 'card.reopened': 'بازگشایی وظیفه', 'card.deleted': 'حذف وظیفه',
  'card.attachments.updated': 'تغییر پیوست‌های وظیفه',
};

export function AnalyticsOrderTimeline({ list }: { list: Activity[] }) {
  return <Card sx={{ height: 1 }}>
    <CardHeader title="خط زمانی فعالیت‌ها" />
    <Stack component="ol" sx={{ listStyle: 'none', m: 0, p: 3 }}>
      {list.length === 0 && <Typography variant="body2" color="text.secondary">هنوز فعالیتی ثبت نشده است.</Typography>}
      {list.map((item, index) => <Box component="li" key={item.id} sx={{
        position: 'relative', ps: 2.5, pb: 2.5, ms: 0.5,
        borderInlineStart: '2px solid', borderColor: index < list.length - 1 ? 'divider' : 'transparent',
        '&::before': { content: '""', position: 'absolute', insetInlineStart: -6, top: 5,
          borderRadius: 100, width: 10, height: 10, bgcolor: item.event === 'card.decided' ? 'success.main' : 'primary.main',
          boxShadow: '0 0 0 4px white' },
      }}>
        <Typography variant="subtitle2">{labels[item.event] ?? item.event} · {item.title}</Typography>
        <Typography variant="caption" color="text.secondary">{item.actor ?? 'کاربر حذف‌شده'} · {timeLabel.format(new Date(item.created_at))}</Typography>
      </Box>)}
    </Stack>
  </Card>;
}
