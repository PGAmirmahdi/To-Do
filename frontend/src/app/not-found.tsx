'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Button, Stack, Typography } from '@mui/material';

export default function NotFound() {
  return <Stack component="main" sx={{ minHeight: '100dvh', alignItems: 'center', justifyContent: 'center', textAlign: 'center', p: 3, gap: 2.5 }}>
    <Image alt="" src="/assets/illustrations/illustration-404.svg" width={280} height={220} priority />
    <Typography variant="h4" component="h1">صفحه پیدا نشد</Typography>
    <Button variant="contained" component={Link} href="/dashboard">بازگشت به داشبورد</Button>
  </Stack>;
}
