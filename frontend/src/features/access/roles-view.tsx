'use client';

import { useState } from 'react';
import { Alert, Autocomplete, Button, Card, CircularProgress, Divider, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';

import { Label } from 'src/components/label';
import { useAccount } from 'src/layouts/dashboard/account-context';
import { permissionNames, roleNames, type Account } from 'src/lib/account';
import { api } from 'src/lib/api';
import { useResource } from 'src/lib/use-resource';
import { ConfirmDelete, Editor } from 'src/features/board/board-dialogs';
import type { Permission, Role } from './types';

export function RolesView() {
  const actor = useAccount();
  return actor.permissions.includes('roles.manage') ? <RoleManagement actor={actor} />
    : <Alert severity="warning">برای مدیریت نقش‌ها دسترسی ندارید.</Alert>;
}

type Change = { type: 'role'; value?: Role } | { type: 'permission'; value?: Permission };

function RoleManagement({ actor }: { actor: Account }) {
  const roles = useResource<{ data: Role[] }>('role-catalog');
  const permissions = useResource<{ data: Permission[] }>('permissions');
  const [edit, setEdit] = useState<Change>();
  const [remove, setRemove] = useState<Change>();
  const owner = actor.roles.includes('super-admin');
  const permissionOptions = permissions.data?.data.filter(({ name }) => owner || actor.permissions.includes(name)) ?? [];
  const canManageRole = (role: Role) => role.name !== 'super-admin' && !actor.roles.includes(role.name)
    && (owner || role.permissions.every(({ name }) => actor.permissions.includes(name)));
  const refresh = () => { roles.refresh(); permissions.refresh(); };

  return <Stack spacing={3}>
    <Typography variant="h4" component="h1">نقش‌ها و دسترسی‌ها</Typography>
    {(roles.error || permissions.error) && <Alert severity="error">{roles.error || permissions.error}</Alert>}
    {(roles.pending || permissions.pending) && <CircularProgress size={24} />}
    <Card sx={{ p: 2.5 }}>
      <Stack spacing={2}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography variant="h6">نقش‌ها</Typography>
          <Button size="small" variant="contained" onClick={() => setEdit({ type: 'role' })} sx={{ gap: 0.5 }}><AddRounded fontSize="small" />نقش جدید</Button>
        </Stack>
        <Divider />
        {roles.data?.data.map((role) => <Stack key={role.id} direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', gap: 1.5 }}>
          <Stack spacing={1}>
            <Typography variant="subtitle2">{roleNames[role.name] ?? role.name}</Typography>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.6 }}>
              {role.permissions.map((item) => <Label color="info" key={item.id}>{permissionNames[item.name] ?? item.name}</Label>)}
            </Stack>
          </Stack>
          {canManageRole(role) && <Stack direction="row" sx={{ alignSelf: 'start' }}>
            <Button size="small" onClick={() => setEdit({ type: 'role', value: role })}>ویرایش</Button>
            <Button size="small" color="error" onClick={() => setRemove({ type: 'role', value: role })}>حذف</Button>
          </Stack>}
        </Stack>)}
      </Stack>
    </Card>
    <Card sx={{ p: 2.5 }}>
      <Stack spacing={1.5}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Typography variant="h6">مجوزها</Typography>
          <Button size="small" variant="outlined" onClick={() => setEdit({ type: 'permission' })} sx={{ gap: 0.5 }}><AddRounded fontSize="small" />مجوز جدید</Button>
        </Stack>
        <Divider />
        {permissions.data?.data.map((permission) => <Stack key={permission.id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
          <Stack><Typography variant="subtitle2">{permissionNames[permission.name] ?? permission.name}</Typography>
            <Typography variant="caption" color="text.secondary"><bdi>{permission.name}</bdi></Typography></Stack>
          {!permissionNames[permission.name] && (owner || actor.permissions.includes(permission.name)) && <Stack direction="row">
            <Button size="small" onClick={() => setEdit({ type: 'permission', value: permission })}>ویرایش</Button>
            <Button size="small" color="error" onClick={() => setRemove({ type: 'permission', value: permission })}>حذف</Button>
          </Stack>}
        </Stack>)}
      </Stack>
    </Card>
    {edit?.type === 'role' && <RoleEditor role={edit.value} options={permissionOptions} close={() => setEdit(undefined)} changed={refresh} />}
    {edit?.type === 'permission' && <PermissionEditor permission={edit.value} close={() => setEdit(undefined)} changed={refresh} />}
    {remove?.value && <ConfirmDelete title={remove.type === 'role' ? 'حذف نقش' : 'حذف مجوز'} description={`«${remove.value.name}» حذف می‌شود.`}
      close={() => setRemove(undefined)} remove={async () => {
        await api((remove.type === 'role' ? 'roles/' : 'permissions/') + remove.value?.id, { method: 'DELETE' }); refresh();
      }} />}
  </Stack>;
}

function RoleEditor({ role, options, close, changed }: {
  role?: Role; options: Permission[]; close: () => void; changed: () => void;
}) {
  const [name, setName] = useState(role?.name ?? '');
  const [selected, setSelected] = useState(role?.permissions.map((entry) => entry.name) ?? []);
  return <Editor title={role ? 'ویرایش نقش' : 'نقش جدید'} close={close} changed={changed} save={() => api(role ? 'roles/' + role.id : 'roles', {
    method: role ? 'PATCH' : 'POST', data: { name, permissions: selected },
  })}>
    <TextField label="شناسه نقش" value={name} onChange={(event) => setName(event.target.value)} required autoFocus
      slotProps={{ htmlInput: { dir: 'ltr', maxLength: 80, pattern: '[a-z][a-z0-9_\\-]*' } }} />
    <Autocomplete multiple options={options.map((entry) => entry.name)} value={selected} onChange={(_, value) => setSelected(value)}
      getOptionLabel={(value) => permissionNames[value] ?? value} renderInput={(params) => <TextField {...params} label="مجوزهای نقش" />} />
  </Editor>;
}

function PermissionEditor({ permission, close, changed }: {
  permission?: Permission; close: () => void; changed: () => void;
}) {
  const [name, setName] = useState(permission?.name ?? '');
  return <Editor title={permission ? 'ویرایش مجوز' : 'مجوز جدید'} close={close} changed={changed} save={() =>
    api(permission ? 'permissions/' + permission.id : 'permissions', { method: permission ? 'PATCH' : 'POST', data: { name } })}>
    <TextField label="شناسه مجوز" value={name} onChange={(event) => setName(event.target.value)} required autoFocus
      slotProps={{ htmlInput: { dir: 'ltr', maxLength: 100, pattern: '[a-z][a-z0-9_.\\-]*' } }} />
  </Editor>;
}
