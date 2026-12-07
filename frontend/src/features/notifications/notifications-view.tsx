'use client';

import { useState } from 'react';
import Link from 'next/link';
import AssignmentIndOutlined from '@mui/icons-material/AssignmentIndOutlined';
import NotificationsNoneRounded from '@mui/icons-material/NotificationsNoneRounded';
import { Alert, Button, Card, CircularProgress, Divider, Pagination, Stack, Typography } from '@mui/material';

import { Label } from 'src/components/label';
import { api, post } from 'src/lib/api';
import { errorMessage, timeLabel } from 'src/lib/format';
import { useResource } from 'src/lib/use-resource';
import type { Page } from 'src/features/access/types';

type Notice = {
  id: string; created_at: string; read_at: string | null;
  data: { title: string; body: string; card_id?: number; type: string };
};

export function NotificationsView() {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const { data, pending, error, refresh } = useResource<Page<Notice>>('notifications?page=' + page, 15_000);

  async function mark(id?: string) {
    setBusy(true);
    setActionError('');
    try {
      if (id) await api('notifications/' + id + '/read', { method: 'PATCH' });
      else await post('notifications/read-all');
      refresh();
      window.dispatchEvent(new Event('panel:notifications'));
    } catch (reason) { setActionError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  return <Stack spacing={2.5}>
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      <Typography variant="h4" component="h1">اعلان‌ها</Typography>
      <Button variant="outlined" disabled={busy || !data?.total} onClick={() => void mark()}>خواندن همه</Button>
    </Stack>
    {(error || actionError) && <Alert severity="error">{actionError || error}</Alert>}
    {pending && <CircularProgress size={24} />}
    {data && <Card sx={{ p: 2.5 }}><Stack divider={<Divider />} spacing={2}>
      {data.data.length === 0 && <Typography color="text.secondary">هنوز اعلانی برای شما ثبت نشده است.</Typography>}
      {data.data.map((notice) => <Stack key={notice.id} direction="row" sx={{ alignItems: 'flex-start', gap: 1.5 }}>
        {notice.data.type === 'admin_task_assigned' ? <AssignmentIndOutlined color="primary" /> : <NotificationsNoneRounded color="info" />}
        <Stack spacing={0.7} sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
            <Typography variant="subtitle2">{notice.data.title}</Typography>
            {!notice.read_at && <Label color="info">خوانده‌نشده</Label>}
          </Stack>
          <Typography variant="body2">{notice.data.body}</Typography>
          <Typography variant="caption" color="text.secondary">{timeLabel.format(new Date(notice.created_at))}</Typography>
          <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
            {!!notice.data.card_id && <Button component={Link} size="small" href={`/board?card=${notice.data.card_id}`} onClick={() => {
              if (!notice.read_at) void mark(notice.id);
            }}>مشاهده وظیفه</Button>}
            {!notice.read_at && <Button size="small" color="inherit" disabled={busy} onClick={() => void mark(notice.id)}>خواندم</Button>}
          </Stack>
        </Stack>
      </Stack>)}
      {data.last_page > 1 && <Pagination count={data.last_page} page={page} onChange={(_, value) => setPage(value)} />}
    </Stack></Card>}
  </Stack>;
}
