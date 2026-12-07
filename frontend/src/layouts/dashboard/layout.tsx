'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import MenuRounded from '@mui/icons-material/MenuRounded';
import MenuOpenRounded from '@mui/icons-material/MenuOpenRounded';
import NotificationsNoneRounded from '@mui/icons-material/NotificationsNoneRounded';
import LogoutRounded from '@mui/icons-material/LogoutRounded';
import ManageAccountsOutlined from '@mui/icons-material/ManageAccountsOutlined';
import { FcGoogle } from 'react-icons/fc';
import { Alert, Badge, Box, Button, Drawer, IconButton, Menu, MenuItem, Stack, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';

import { BrandMark } from 'src/components/logo';
import { OnlinePeople } from 'src/components/online-people';
import { UserAvatar } from 'src/components/user-avatar';
import { TaskAlertProvider } from 'src/features/notifications/task-alert-provider';
import { EditProfileDialog } from 'src/features/profile/edit-profile-dialog';
import { roleNames, type Account } from 'src/lib/account';
import { api, ApiError, post } from 'src/lib/api';
import { errorMessage } from 'src/lib/format';
import { PanelRealtimeProvider, usePanelPresence } from 'src/lib/panel-realtime';
import { enablePush, pushConfigured } from 'src/lib/push';
import { useResource } from 'src/lib/use-resource';
import { AccountContext } from './account-context';
import { PanelNav } from './nav';

function PanelHeader({ account, onMenu, menuOpen, desktop, onAccountChange }: {
  account: Account; onMenu: () => void; menuOpen: boolean; desktop: boolean; onAccountChange: (updated: Account) => void;
}) {
  const router = useRouter();
  const path = usePathname();
  const { data, refresh } = useResource<{ count: number }>('notifications/unread-count', 15_000);
  const online = usePanelPresence('panel.online');
  const menuLabel = menuOpen ? 'بستن سایدبار' : 'باز کردن سایدبار';
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [editing, setEditing] = useState(false);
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
        <Tooltip title={menuLabel}>
          <IconButton aria-label={menuLabel} aria-expanded={menuOpen} aria-controls={desktop ? 'panel-sidebar' : 'panel-mobile-sidebar'} onClick={onMenu}>
            {menuOpen ? <MenuOpenRounded /> : <MenuRounded />}
          </IconButton>
        </Tooltip>
        <Typography variant="subtitle2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>فضای کاری تیم</Typography>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <OnlinePeople ready={online.ready} people={online.members.map((person) => person.id === account.id
          ? { ...person, name: account.name, avatar_index: account.avatar_index }
          : person)} compact />
        <IconButton component={Link} href="/notifications" aria-label="اعلان‌ها">
          <Badge badgeContent={data?.count ?? 0} color="error"><NotificationsNoneRounded /></Badge>
        </IconButton>
        <IconButton onClick={(event) => setAnchor(event.currentTarget)} aria-label="منوی حساب"
          aria-haspopup="menu" aria-expanded={!!anchor}>
          <UserAvatar name={account.name} avatar_index={account.avatar_index} />
        </IconButton>
        <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
          <Box sx={{ px: 2, py: 1, minWidth: 215 }}>
            <Typography variant="subtitle2">{account.name}</Typography>
            <Typography variant="caption" color="text.secondary">{account.roles.map((role) => roleNames[role] ?? role).join('، ')}</Typography>
          </Box>
          <MenuItem onClick={() => { setAnchor(null); setEditing(true); }}>
            <ManageAccountsOutlined fontSize="small" sx={{ marginInlineEnd: 1 }} />ویرایش پروفایل
          </MenuItem>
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
    {editing && <EditProfileDialog account={account} onClose={() => setEditing(false)} onSave={(updated) => {
      onAccountChange(updated);
      setEditing(false);
      setFailure(false);
      setMessage('پروفایل ذخیره شد.');
    }} />}
    {message && <Alert severity={failure ? 'error' : 'success'} onClose={() => setMessage('')} sx={{ m: 2 }}>{message}</Alert>}
  </>;
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('lg'));
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [account, setAccount] = useState<Account>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [sidebar, setSidebar] = useState(true);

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
      : <Box role="status" aria-label="در حال بررسی حساب"><BrandMark size={112} loading /></Box>}
  </Stack>;

  return <AccountContext.Provider value={account}>
    <PanelRealtimeProvider key={account.id}>
      <TaskAlertProvider>
        <Box sx={{
          minHeight: '100dvh', bgcolor: 'background.default', display: 'grid',
          gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: sidebar ? '248px minmax(0,1fr)' : '0px minmax(0,1fr)' },
          transition: theme.transitions.create('grid-template-columns', { duration: 260 }),
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}>
          <Box component="aside" id="panel-sidebar" inert={!sidebar} aria-hidden={!sidebar} sx={{
            display: { xs: 'none', lg: 'block' }, position: 'sticky', top: 0, height: '100dvh', minWidth: 0,
            overflow: 'hidden', bgcolor: 'background.paper',
          }}>
            <Box sx={{ width: 248, height: 1, overflowY: 'auto', borderInlineEnd: 1, borderColor: 'divider' }}><PanelNav /></Box>
          </Box>
          <Drawer anchor="right" open={!desktop && mobileMenu} onClose={() => setMobileMenu(false)} keepMounted
            transitionDuration={reducedMotion ? 0 : undefined}
            slotProps={{ paper: { id: 'panel-mobile-sidebar', sx: { width: 248 } } }}>
            <PanelNav onNavigate={() => setMobileMenu(false)} onClose={() => setMobileMenu(false)} />
          </Drawer>
          <Box sx={{ minWidth: 0 }}>
            <PanelHeader account={account} desktop={desktop} menuOpen={desktop ? sidebar : mobileMenu}
              onMenu={() => desktop ? setSidebar((open) => !open) : setMobileMenu((open) => !open)} onAccountChange={setAccount} />
            <Box component="main" sx={{ p: { xs: 2, sm: 3, xl: 4 }, pb: 6, width: 1, maxWidth: 1680, mx: 'auto' }}>{children}</Box>
          </Box>
        </Box>
      </TaskAlertProvider>
    </PanelRealtimeProvider>
  </AccountContext.Provider>;
}
