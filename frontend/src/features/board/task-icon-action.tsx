import { IconButton, Tooltip, type IconButtonProps } from '@mui/material';

type Props = IconButtonProps & { label: string };

export function TaskIconAction({ label, children, disabled, ...props }: Props) {
  const button = <IconButton size="small" aria-label={label} disabled={disabled} {...props}>{children}</IconButton>;
  return <Tooltip title={label}>{disabled ? <span>{button}</span> : button}</Tooltip>;
}
