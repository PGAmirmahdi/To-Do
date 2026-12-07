import Link from 'next/link';
import ViewKanbanOutlined from '@mui/icons-material/ViewKanbanOutlined';
import NotificationsNoneOutlined from '@mui/icons-material/NotificationsNoneOutlined';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { usePathname } from 'next/navigation';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import ListItemButton from '@mui/material/ListItemButton';
import IconButton from '@mui/material/IconButton';

import { Logo } from 'src/components/logo';
import { SvgColor } from 'src/components/svg-color';
import { useAccount } from './account-context';

const links = [
  { href: '/dashboard', label: 'داشبورد', icon: 'analytics', permission: 'board.view' },
  { href: '/board', label: 'برد وظایف', Icon: ViewKanbanOutlined, permission: 'board.view' },
  { href: '/users', label: 'کاربران', icon: 'user', permission: 'users.manage' },
  { href: '/roles', label: 'نقش‌ها و دسترسی‌ها', icon: 'lock', permission: 'roles.manage' },
  { href: '/notifications', label: 'اعلان‌ها', Icon: NotificationsNoneOutlined },
];

export function PanelNav({ onNavigate, onClose }: { onNavigate?: () => void; onClose?: () => void }) {
  const path = usePathname();
  const account = useAccount();

  return <Stack component="nav" aria-label="منوی پنل" spacing={3} sx={{ p: 2.5 }}>
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', px: 1 }}>
      <Logo href="/dashboard" sx={{ width: 36, height: 36 }} aria-label="خانه پنل وظایف" />
      <Typography variant="subtitle1">پنل وظایف</Typography>
      {onClose && <IconButton size="small" aria-label="بستن سایدبار" onClick={onClose} sx={{ marginInlineStart: 'auto' }}>
        <CloseRounded fontSize="small" />
      </IconButton>}
    </Stack>
    <Box>
      <Stack spacing={0.5}>
        {links.filter((link) => !link.permission || account.permissions.includes(link.permission)).map((link) => (
          <ListItemButton key={link.href} component={Link} href={link.href} selected={path === link.href}
            onClick={onNavigate} sx={{ gap: 1.5, minHeight: 48, borderRadius: 1, color: 'text.secondary',
              '&.Mui-selected': { color: 'primary.dark', bgcolor: 'primary.lighter' } }}>
            {link.Icon ? <link.Icon sx={{ width: 22, height: 22 }} /> : <SvgColor src={`/assets/icons/navbar/ic-${link.icon}.svg`} sx={{ width: 22, height: 22 }} />}
            <Typography variant="body2" sx={{ fontWeight: path === link.href ? 750 : 550 }}>{link.label}</Typography>
          </ListItemButton>
        ))}
      </Stack>
    </Box>
  </Stack>;
}
