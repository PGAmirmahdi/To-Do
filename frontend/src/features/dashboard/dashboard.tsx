'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Alert, Box, Button, Card, CardHeader, CircularProgress, Grid, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import DashboardRounded from '@mui/icons-material/DashboardRounded';
import PendingActionsRounded from '@mui/icons-material/PendingActionsRounded';
import TaskAltRounded from '@mui/icons-material/TaskAltRounded';
import CancelOutlined from '@mui/icons-material/CancelOutlined';
import ViewKanbanRounded from '@mui/icons-material/ViewKanbanRounded';

import { Chart, useChart } from 'src/components/chart';
import { Label } from 'src/components/label';
import { useAccount } from 'src/layouts/dashboard/account-context';
import { faNumber } from 'src/lib/format';
import { useResource } from 'src/lib/use-resource';
import { AnalyticsOrderTimeline, type Activity } from 'src/sections/overview/analytics-order-timeline';
import type { BoardSummary } from 'src/features/board/types';

type DashboardData = {
  summary: BoardSummary;
  days: { date: string; created: number; completed: number }[];
  timeline: Activity[];
  my_cards: { id: number; title: string; box: { title: string } }[];
};

const metrics = [
  { key: 'cards', title: 'کل وظایف برد', color: 'primary', Icon: DashboardRounded },
  { key: 'pending', title: 'در انتظار', color: 'warning', Icon: PendingActionsRounded },
  { key: 'done', title: 'انجام‌شده', color: 'success', Icon: TaskAltRounded },
  { key: 'canceled', title: 'لغوشده', color: 'error', Icon: CancelOutlined },
] as const;

function WeeklyChart({ days }: { days: DashboardData['days'] }) {
  const theme = useTheme();
  const weekday = new Intl.DateTimeFormat('fa-IR', { weekday: 'short', timeZone: 'Asia/Tehran' });
  const largest = Math.max(1, ...days.flatMap(({ created, completed }) => [created, completed]));
  const step = Math.max(1, Math.ceil(largest / 5));
  const ticks = Math.ceil(largest / step);
  const options = useChart({
    colors: [theme.palette.primary.main, theme.palette.success.main],
    xaxis: { categories: days.map(({ date }) => weekday.format(new Date(date))) },
    yaxis: { min: 0, max: step * ticks, tickAmount: ticks, labels: { formatter: (value) => faNumber.format(value) } },
    stroke: { width: 2, curve: 'straight', dashArray: [0, 5] }, legend: { show: true, position: 'top' },
    chart: { fontFamily: 'Vazirmatn Variable', animations: { enabled: false } },
  });

  return <Card sx={{ height: 1 }}>
    <CardHeader title="فعالیت هفتگی" subheader="ایجاد وظیفه و ثبت نتیجه در ۷ روز اخیر" />
    <Chart type="area" series={[
      { name: 'وظیفه جدید', data: days.map(({ created }) => created) },
      { name: 'نتیجه ثبت‌شده', data: days.map(({ completed }) => completed) },
    ]} options={options} sx={{ px: 2, height: 310, my: 1 }} />
  </Card>;
}

export function Dashboard() {
  const account = useAccount();
  if (!account.permissions.includes('board.view')) {
    return <Stack spacing={2}><Typography variant="h4">داشبورد</Typography>
      <Alert severity="info">نقش شما دسترسی مشاهده برد را ندارد. بخش‌های مجاز در منو در دسترس‌اند.</Alert></Stack>;
  }
  return <DashboardOverview name={account.name} />;
}

function DashboardOverview({ name }: { name: string }) {
  const { data, error, pending } = useResource<DashboardData>('dashboard', 30_000);

  return <Stack spacing={3}>
    <Typography variant="h4" component="h1">داشبورد</Typography>
    <Card sx={{ p: { xs: 2.5, md: 3.5 }, bgcolor: 'primary.lighter', color: 'primary.darker', boxShadow: 'none' }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Stack spacing={1.5} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
          <Typography variant="h5">{name}، خوش آمدید</Typography>
          <Typography variant="body2">وضعیت کارهای تیم و تازه‌ترین فعالیت‌ها را مرور کنید.</Typography>
          <Button variant="contained" component={Link} href="/board" sx={{ gap: 1 }}><ViewKanbanRounded fontSize="small" />باز کردن برد</Button>
        </Stack>
        <Box sx={{ display: { xs: 'none', sm: 'block' }, flexShrink: 0 }}><Image alt="" src="/assets/illustrations/illustration-dashboard.webp" width={180} height={144} style={{ objectFit: 'contain' }} /></Box>
      </Stack>
    </Card>
    {error && <Alert severity="error">{error}</Alert>}
    {pending && <CircularProgress size={25} aria-label="در حال دریافت داشبورد" />}
    {data && <>
      <Grid container spacing={2.5}>
        {metrics.map(({ key, title, color, Icon }) => <Grid key={key} size={{ xs: 6, md: 3 }}>
          <Card sx={(theme) => ({ p: { xs: 1.8, md: 2.5 }, color: `${color}.darker`, boxShadow: 'none',
            background: `linear-gradient(135deg, ${theme.palette[color].lighter}, #fff)` })}>
            <Icon sx={{ fontSize: 29, mb: 1.4, color: `${color}.dark` }} />
            <Typography variant="subtitle2">{title}</Typography>
            <Typography variant="h4">{faNumber.format(data.summary[key])}</Typography>
          </Card>
        </Grid>)}
      </Grid>
      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, md: 7 }}><WeeklyChart days={data.days} /></Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Card sx={{ height: 1 }}><CardHeader title="وظایف من" />
            <Stack sx={{ p: 3, gap: 1.5 }}>
              {data.my_cards.length === 0 && <Typography variant="body2" color="text.secondary">وظیفهٔ در انتظاری به شما اختصاص داده نشده است.</Typography>}
              {data.my_cards.map((card) => <Stack key={card.id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                <Button size="small" component={Link} href={`/board?card=${card.id}`}>{card.title}</Button>
                <Label>{card.box.title}</Label>
              </Stack>)}
            </Stack>
          </Card>
        </Grid>
        <Grid size={12}><AnalyticsOrderTimeline list={data.timeline} /></Grid>
      </Grid>
    </>}
  </Stack>;
}
