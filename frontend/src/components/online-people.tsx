import { Box, Stack, Tooltip, Typography } from '@mui/material';
import GroupsOutlined from '@mui/icons-material/GroupsOutlined';

import { UserAvatar } from './user-avatar';
import { faNumber } from 'src/lib/format';
import type { OnlinePerson } from 'src/lib/panel-realtime';

const limit = 5;

export function OnlinePeople({ people, ready, compact = false }: { people: OnlinePerson[]; ready: boolean; compact?: boolean }) {
  const size = compact ? 23 : 31;
  const label = ready ? faNumber.format(people.length) + ' کاربر آنلاین' : 'اتصال زنده برقرار نیست';
  const remainder = people.length - limit;

  return <Tooltip title={<Box sx={{ maxHeight: 230, overflowY: 'auto', px: 0.6, py: 0.4 }}>
    <Typography variant="caption" sx={{ fontWeight: 700 }}>{label}</Typography>
    {people.map((person) => <Typography key={person.id} variant="caption" component="div">{person.name}</Typography>)}
  </Box>}>
    <Stack component="span" direction="row" alignItems="center" tabIndex={0} role="group" aria-label={label} data-online-people
      sx={{ flexShrink: 0, borderRadius: 2, minHeight: size, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
      {(!ready || !people.length) && <GroupsOutlined sx={{ fontSize: size, color: 'text.secondary' }} />}
      {people.slice(0, limit).map((person, index) => <Box component="span" key={person.id} sx={{
        border: '2px solid', borderColor: 'background.paper', borderRadius: '50%', marginInlineStart: index ? '-6px' : 0,
        position: 'relative',
      }}>
        <UserAvatar name={person.name} avatar_index={person.avatar_index} size={size} />
      </Box>)}
      {remainder > 0 && <Typography component="span" variant="caption" dir="ltr" sx={{
        bgcolor: 'primary.lighter', color: 'primary.dark', borderRadius: '50%', minWidth: size + 2, minHeight: size + 2,
        display: 'grid', placeItems: 'center', px: 0.45, fontWeight: 720,
      }}>+{faNumber.format(remainder)}</Typography>}
    </Stack>
  </Tooltip>;
}
