'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import MenuRounded from '@mui/icons-material/MenuRounded';
import NotificationsNoneRounded from '@mui/icons-material/NotificationsNoneRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import { FcGoogle } from 'react-icons/fc';
import { Alert, Avatar, Badge, Box, Button, Drawer, IconButton, Menu, MenuItem, Stack, Typography } from '@mui/material';

import { BrandMark } from 'src/components/logo';
import { roleNames, type Account } from 'src/lib/account';
import { api, ApiError, post } from 'src/lib/api';
import { errorMessage } from 'src/lib/format';
import { enablePush, pushConfigured } from 'src/lib/push';
import { useResource } from 'src/lib/use-resource';
import { AccountContext } from './account-context';
import { PanelNav } from './nav';

function PanelHeader({ account, onMenu }: { account: Account; onMenu: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const { data, refresh } = useResource<{ count: number }>('notifications/unread-count', 15_000);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState(false);
  useEffect(() => { refresh(); }, [path, refresh]);
  useEffect(() => {
    window.addEventListener('panel:notifications', refresh);
    return () => window.removeEventListener('panel:notifications', refresh);
  }, [refresh]);

  async function run(action: () => Promise<void>) {
    setAnchor(null);
    setMessage('');
    setFailure(false);
    try { await action(); }
    catch (reason) { setMessage(errorMessage(reason)); setFailure(true); }
  }

  return <>
    <Stack component="header" direction="row" sx={{
      position: 'sticky', top: 0, zIndex: 10, px: { xs: 2, md: 4 }, minHeight: 72, bgcolor: 'background.paper',
      borderBottom: 1, borderColor: 'divider', alignItems: 'center', justifyContent: 'space-between',
    }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <IconButton aria-label="باز کردن منو" onClick={onMenu} sx={{ display: { lg: 'none' } }}><MenuRounded /></IconButton>
        <Typography variant="subtitle2" color="text.secondary">فضای کاری تیم</Typography>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <IconButton component={Link} href="/notifications" aria-label="اعلان‌ها">
          <Badge badgeContent={data?.count ?? 0} color="error"><NotificationsNoneRounded /></Badge>
        </IconButton>
        <IconButton onClick={(event) => setAnchor(event.currentTarget)} aria-label="منوی حساب"
          aria-haspopup="menu" aria-expanded={!!anchor}>
          <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.lighter', color: 'primary.dark', fontSize: 16 }}>{account.name[0]}</Avatar>
        </IconButton>
        <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
          <Box sx={{ px: 2, py: 1, minWidth: 215 }}>
            <Typography variant="subtitle2">{account.name}</Typography>
            <Typography variant="caption" color="text.secondary">{account.roles.map((role) => roleNames[role] ?? role).join('، ')}</Typography>
          </Box>
          {!account.google_linked && <MenuItem onClick={() => void run(async () => {
            const result = await post<{ url: string }>('auth/google/link');
            window.location.assign(result.url);
          })}><FcGoogle size={18} style={{ marginInlineEnd: 8 }} />اتصال حساب Google</MenuItem>}
          {pushConfigured && <MenuItem onClick={() => void run(async () => {
            await enablePush();
            setMessage('اعلان برای این دستگاه فعال شد.');
          })}>فعال‌سازی اعلان این دستگاه</MenuItem>}
          <MenuItem onClick={() => void run(async () => { await post('auth/logout'); router.replace('/login'); })}>
            <LogoutRounded fontSize="small" sx={{ marginInlineEnd: 1 }} />خروج
          </MenuItem>
        </Menu>
      </Stack>
    </Stack>
    {message && <Alert severity={failure ? 'error' : 'success'} onClose={() => setMessage('')} sx={{ m: 2 }}>{message}</Alert>}
  </>;
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [account, setAccount] = useState<Account>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api<Account>('auth/account', { signal: controller.signal }).then(setAccount).catch((reason) => {
      if (controller.signal.aborted) return;
      if (reason instanceof ApiError && reason.status === 401) router.replace('/login');
      else setError(errorMessage(reason));
    });
    return () => controller.abort();
  }, [router, retry]);

  if (!account) return <Stack sx={{ minHeight: '100dvh', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
    {error ? <><Alert severity="error">{error}</Alert><Button onClick={() => { setError(''); setRetry(retry + 1); }}>تلاش دوباره</Button></>
      : <Box role="status" aria-label="در حال بررسی حساب"><BrandMark size={112} animated /></Box>}
  </Stack>;

  return <AccountContext.Provider value={account}>
    <Box sx={{ minHeight: '100dvh', bgcolor: 'background.default', display: 'grid', gridTemplateColumns: { lg: '248px minmax(0,1fr)' } }}>
      <Box component="aside" sx={{ display: { xs: 'none', lg: 'block' }, position: 'sticky', top: 0, height: '100dvh',
        overflowY: 'auto', borderInlineEnd: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <PanelNav />
      </Box>
      <Drawer anchor="right" open={menu} onClose={() => setMenu(false)} slotProps={{ paper: { sx: { width: 248 } } }}>
        <PanelNav onNavigate={() => setMenu(false)} />
      </Drawer>
      <Box sx={{ minWidth: 0 }}>
        <PanelHeader account={account} onMenu={() => setMenu(true)} />
        <Box component="main" sx={{ p: { xs: 2, sm: 3, xl: 4 }, pb: 6, width: 1, maxWidth: 1680, mx: 'auto' }}>{children}</Box>
      </Box>
    </Box>
  </AccountContext.Provider>;
}
