'use client';

import { useDeferredValue, useState } from 'react';
import { Alert, Autocomplete, Box, Button, Card, CircularProgress, FormControlLabel, MenuItem, Pagination, Stack, Switch, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import PersonAddAltRounded from '@mui/icons-material/PersonAddAltRounded';

import { Label } from 'src/components/label';
import { UserAvatar } from 'src/components/user-avatar';
import { useAccount } from 'src/layouts/dashboard/account-context';
import { roleNames } from 'src/lib/account';
import { api } from 'src/lib/api';
import { faNumber } from 'src/lib/format';
import { useResource } from 'src/lib/use-resource';
import { ConfirmDelete, Editor } from 'src/features/board/board-dialogs';
import type { ManagedUser, Page, Role } from './types';

export function UsersView() {
  const account = useAccount();
  return account.permissions.includes('users.manage') ? <UsersTable actor={account.id} />
    : <Alert severity="warning">برای مدیریت کاربران دسترسی ندارید.</Alert>;
}

function UsersTable({ actor }: { actor: number }) {
  const [search, setSearch] = useState('');
  const [field, setField] = useState('name');
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState<ManagedUser | 'new'>();
  const [remove, setRemove] = useState<ManagedUser>();
  const term = useDeferredValue(search.trim());
  const params = new URLSearchParams({ page: String(page) });
  if (term) params.set('filter[' + field + ']', term);
  const { data, pending, refresh, error } = useResource<Page<ManagedUser>>('users?' + params.toString());
  const roles = useResource<{ data: Role[] }>('roles');

  return <Stack spacing={2.5}>
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
      <Typography variant="h4" component="h1">کاربران</Typography>
      <Button variant="contained" sx={{ gap: 1 }} disabled={!roles.data} onClick={() => setEdit('new')}><PersonAddAltRounded fontSize="small" />کاربر جدید</Button>
    </Stack>
    <Card>
      <Stack direction="row" sx={{ px: 2, py: 2, gap: 1.5, flexWrap: 'wrap' }}>
        <TextField select size="small" label="جستجو بر اساس" value={field} onChange={(event) => { setField(event.target.value); setPage(1); }} sx={{ minWidth: 145 }}>
          <MenuItem value="name">نام</MenuItem><MenuItem value="email">ایمیل</MenuItem><MenuItem value="phone">شماره همراه</MenuItem>
        </TextField>
        <TextField type="search" size="small" label="جستجوی کاربر" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      </Stack>
      {(error || roles.error) && <Alert severity="error" sx={{ mx: 2 }}>{error || roles.error}</Alert>}
      {pending && <CircularProgress size={24} sx={{ m: 2 }} />}
      <TableContainer><Table size="small">
        <TableHead><TableRow>{['نام', 'ایمیل', 'شماره همراه', 'نقش‌ها', 'وضعیت', 'عملیات'].map((name) => <TableCell key={name} align="right">{name}</TableCell>)}</TableRow></TableHead>
        <TableBody>
          {data?.data.length === 0 && <TableRow><TableCell colSpan={6} align="center">کاربری پیدا نشد.</TableCell></TableRow>}
          {data?.data.map((user) => <TableRow key={user.id} hover>
            <TableCell align="right"><Stack direction="row" sx={{ alignItems: 'center', gap: 1, whiteSpace: 'nowrap' }}>
              <UserAvatar name={user.name} avatar_index={user.avatar_index} size={28} />
              <Typography variant="subtitle2">{user.name}</Typography>
            </Stack></TableCell>
            <TableCell align="right"><bdi>{user.email ?? '—'}</bdi></TableCell>
            <TableCell align="right"><bdi>{user.phone ?? '—'}</bdi></TableCell>
            <TableCell align="right"><Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
              {user.roles.map((role) => <Label key={role} color="primary">{roleNames[role] ?? role}</Label>)}</Stack></TableCell>
            <TableCell align="right"><Label color={user.active ? 'success' : 'default'}>{user.active ? 'فعال' : 'غیرفعال'}</Label></TableCell>
            <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
              {user.id !== actor && !user.roles.includes('super-admin') && <>
                <Button size="small" disabled={!roles.data} onClick={() => setEdit(user)}>ویرایش</Button>
                <Button size="small" color="error" onClick={() => setRemove(user)}>حذف</Button>
              </>}
            </TableCell>
          </TableRow>)}
        </TableBody>
      </Table></TableContainer>
      {data && <Stack direction="row" sx={{ p: 2, alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="caption" color="text.secondary">{faNumber.format(data.total)} کاربر</Typography>
        <Pagination count={data.last_page} page={page} onChange={(_, value) => setPage(value)} />
      </Stack>}
    </Card>
    {edit && <UserEditor key={edit === 'new' ? 'new' : edit.id} user={edit === 'new' ? undefined : edit}
      roles={roles.data?.data.filter((role) => role.name !== 'super-admin') ?? []} close={() => setEdit(undefined)} changed={refresh} />}
    {remove && <ConfirmDelete title="حذف کاربر" description={`حساب «${remove.name}» برای همیشه حذف می‌شود.`}
      close={() => setRemove(undefined)} remove={async () => {
        await api('users/' + remove.id, { method: 'DELETE' });
        if (data?.data.length === 1 && page > 1) setPage(page - 1);
        else refresh();
      }} />}
  </Stack>;
}

function UserEditor({ user, roles, close, changed }: {
  user?: ManagedUser; roles: Role[]; close: () => void; changed: () => void;
}) {
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [password, setPassword] = useState('');
  const [selected, setSelected] = useState(user?.roles ?? ['member']);
  const [active, setActive] = useState(user?.active ?? true);

  return <Editor title={user ? 'ویرایش کاربر' : 'کاربر جدید'} close={close} changed={changed} save={() => api(user ? 'users/' + user.id : 'users', {
    method: user ? 'PATCH' : 'POST', data: { name, email, phone, password, roles: selected, active },
  })}>
    <TextField label="نام و نام خانوادگی" value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
    <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { sm: '1fr 1fr' } }}>
      <TextField label="ایمیل" type="email" value={email} onChange={(event) => setEmail(event.target.value)} slotProps={{ htmlInput: { dir: 'ltr' } }} />
      <TextField label="شماره همراه" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} slotProps={{ htmlInput: { dir: 'ltr' } }} />
    </Box>
    <TextField label={user ? 'رمز عبور جدید' : 'رمز عبور'} type="password" value={password} autoComplete="new-password"
      onChange={(event) => setPassword(event.target.value)} helperText={user ? 'در صورت خالی بودن، رمز فعلی حفظ می‌شود.' : 'برای ورود با رمز عبور حداقل ۱۰ نویسه وارد کنید.'}
      slotProps={{ htmlInput: { minLength: 10, maxLength: 72, dir: 'ltr' } }} />
    <Autocomplete multiple options={roles.map((role) => role.name)} value={selected} onChange={(_, value) => setSelected(value)}
      getOptionLabel={(role) => roleNames[role] ?? role} renderInput={(params) => <TextField {...params} label="نقش‌ها" />} />
    <FormControlLabel control={<Switch checked={active} onChange={(_, value) => setActive(value)} />} label="حساب فعال" />
  </Editor>;
}
