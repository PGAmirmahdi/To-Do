import Avatar from '@mui/material/Avatar';

export const PROFILE_AVATAR_COUNT = 25;

export function UserAvatar({ name, avatar_index, size = 34, className }: {
  name: string;
  avatar_index: number | null;
  size?: number;
  className?: string;
}) {
  const validAvatar = avatar_index !== null && Number.isInteger(avatar_index)
    && avatar_index >= 1 && avatar_index <= PROFILE_AVATAR_COUNT;

  return (
    <Avatar
      className={className}
      alt=""
      src={validAvatar ? `/assets/images/avatar/avatar-${avatar_index}.webp` : undefined}
      sx={{ width: size, height: size, bgcolor: 'primary.lighter', color: 'primary.dark', fontSize: Math.round(size / 2) }}
    >
      {name.trim()[0]}
    </Avatar>
  );
}
