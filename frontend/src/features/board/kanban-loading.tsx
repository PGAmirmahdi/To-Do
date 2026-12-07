import { Box, Skeleton, Stack } from '@mui/material';

export function KanbanLoading() {
  return (
    <Stack direction="row" role="status" aria-label="در حال دریافت برد" sx={{ gap: 2, overflow: 'hidden', pb: 2 }}>
      {[0, 1, 2].map((column) => (
        <Box key={column} aria-hidden="true" sx={{
          width: { xs: 'min(82vw, 300px)', sm: 300 }, flexShrink: 0, border: 1,
          borderColor: 'divider', borderRadius: 2, bgcolor: 'grey.200', p: 1.4,
        }}>
          <Skeleton animation={false} width="45%" height={26} sx={{ mb: 1 }} />
          <Skeleton animation={false} variant="rounded" width={76} height={21} sx={{ mb: 1.5 }} />
          <Stack spacing={1.15}>
            {[0, 1, 2].map((card) => <Skeleton key={card} animation={false} variant="rounded" height={76} />)}
          </Stack>
        </Box>
      ))}
    </Stack>
  );
}
