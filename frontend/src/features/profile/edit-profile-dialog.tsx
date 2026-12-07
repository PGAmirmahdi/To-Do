import { useId, useState, type FormEvent } from 'react';
import { Alert, Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';

import { PROFILE_AVATAR_COUNT, UserAvatar } from 'src/components/user-avatar';
import type { Account } from 'src/lib/account';
import { api } from 'src/lib/api';
import { errorMessage, faNumber } from 'src/lib/format';

const avatars = Array.from({ length: PROFILE_AVATAR_COUNT }, (_, index) => index + 1);

export function EditProfileDialog({ account, onClose, onSave }: {
  account: Account;
  onClose: () => void;
  onSave: (account: Account) => void;
}) {
  const titleId = useId();
  const [name, setName] = useState(account.name);
  const [avatarIndex, setAvatarIndex] = useState(account.avatar_index);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const updated = await api<Account>('auth/profile', {
        method: 'PATCH',
        data: { name: name.trim(), ...(avatarIndex !== null && { avatar_index: avatarIndex }) },
      });
      onSave(updated);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="xs" aria-labelledby={titleId} onClose={saving ? undefined : onClose}>
      <Box component="form" onSubmit={save}>
        <DialogTitle id={titleId}>ویرایش پروفایل</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            {error && <Alert severity="error">{error}</Alert>}
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, minWidth: 0 }}>
              <UserAvatar name={name || account.name} avatar_index={avatarIndex} size={52} />
              <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                <bdi>{account.email ?? account.phone ?? ''}</bdi>
              </Typography>
            </Stack>
            <TextField
              autoFocus
              autoComplete="name"
              label="نام و نام خانوادگی"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={saving}
              required
              slotProps={{ htmlInput: { minLength: 2, maxLength: 120 } }}
            />
            <Box component="fieldset" sx={{ m: 0, p: 0, border: 0, minWidth: 0 }}>
              <Typography component="legend" variant="subtitle2" sx={{ mb: 1 }}>عکس پروفایل</Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(44px, 1fr))', gap: 0.75 }}>
                {avatars.map((avatar) => (
                  <ButtonBase
                    key={avatar}
                    type="button"
                    aria-label={'عکس ' + faNumber.format(avatar)}
                    aria-pressed={avatar === avatarIndex}
                    onClick={() => setAvatarIndex(avatar)}
                    disabled={saving}
                    sx={{
                      justifySelf: 'center',
                      p: '3px',
                      borderRadius: '50%',
                      border: '2px solid',
                      borderColor: avatar === avatarIndex ? 'primary.main' : 'transparent',
                      '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover', borderColor: 'primary.light' },
                    }}
                  >
                    <UserAvatar name={account.name} avatar_index={avatar} size={32} />
                  </ButtonBase>
                ))}
              </Box>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button type="button" onClick={onClose} disabled={saving}>انصراف</Button>
          <Button type="submit" variant="contained" loading={saving}
            disabled={name.trim().length < 2 || (name.trim() === account.name && avatarIndex === account.avatar_index)}>
            ذخیره تغییرات
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
