import { useId } from 'react';
import Link from 'next/link';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography, useMediaQuery } from '@mui/material';
import CheckRounded from '@mui/icons-material/CheckRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import PriorityHighRounded from '@mui/icons-material/PriorityHighRounded';

import { faNumber, timeLabel } from 'src/lib/format';
import { alertLabels, type AlertKind, type TaskAlert } from './task-alerts';
import styles from './task-alert.module.css';

const symbols = {
  success: CheckRounded,
  info: PriorityHighRounded,
  error: CloseRounded,
};

export function TaskAlertIcon({ kind, prominent = false }: { kind: AlertKind; prominent?: boolean }) {
  const Symbol = symbols[kind];
  return <span className={prominent ? `${styles.icon} ${styles.prominent}` : styles.icon} data-kind={kind} aria-hidden="true">
    <Symbol fontSize="inherit" />
  </span>;
}

export function TaskAlertDialog({ alert, timeline, remaining, onClose, onOpenTask }: {
  alert: TaskAlert;
  timeline: TaskAlert[];
  remaining: number;
  onClose: () => void;
  onOpenTask: () => void;
}) {
  const titleId = useId();
  const detailId = useId();
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  return (
    <Dialog
      fullWidth
      maxWidth="xs"
      open
      onClose={onClose}
      aria-labelledby={titleId}
      aria-describedby={detailId}
      transitionDuration={reduceMotion ? 0 : undefined}
      slotProps={{ paper: { sx: { borderRadius: 2.5, m: { xs: 2, sm: 4 } } } }}
    >
      <DialogContent sx={{ p: 0 }}>
        <Box className={styles.hero} data-kind={alert.kind} key={alert.id}>
          <div className={styles.emblem}>
            <span className={styles.spark} />
            <span className={styles.spark} />
            <span className={styles.spark} />
            <TaskAlertIcon kind={alert.kind} prominent />
          </div>
          <Typography className={styles.category} variant="caption">{alertLabels[alert.kind]}</Typography>
          <DialogTitle component="h2" id={titleId} sx={{ p: 0, mt: 0.4, typography: 'h5' }}>
            {alert.title}
          </DialogTitle>
          <Typography id={detailId} variant="body2" color="text.secondary" sx={{ mt: 0.8, overflowWrap: 'anywhere' }}>
            {alert.detail}
          </Typography>
        </Box>

        <Box component="section" sx={{ px: { xs: 2.5, sm: 3 }, py: 2 }} aria-label="خط زمانی اعلان‌ها">
          <Typography component="h3" variant="subtitle2" sx={{ mb: 1.5 }}>خط زمانی اعلان‌ها</Typography>
          <ol className={styles.timeline}>
            {timeline.map((item) => (
              <li key={item.id} className={styles.timelineRow}>
                <TaskAlertIcon kind={item.kind} />
                <div className={styles.timelineText}>
                  <Typography variant="subtitle2" sx={{ overflowWrap: 'anywhere' }}>
                    <span className={styles.srOnly}>{alertLabels[item.kind]}، </span>{item.title}
                  </Typography>
                  <Typography className={styles.timelineDetail} variant="body2" color="text.secondary" title={item.detail}>
                    {item.detail}
                  </Typography>
                  <Typography component="time" dateTime={item.occurredAt} variant="caption" color="text.secondary">
                    {timeLabel.format(new Date(item.occurredAt))}
                  </Typography>
                </div>
              </li>
            ))}
          </ol>
        </Box>
      </DialogContent>

      <DialogActions sx={{ flexWrap: 'wrap', gap: 1, px: { xs: 2.5, sm: 3 }, pb: 2 }}>
        {alert.taskId && <Button component={Link} href={`/board?card=${alert.taskId}`} onClick={onOpenTask}>مشاهده وظیفه</Button>}
        <Button autoFocus variant="contained" onClick={onClose}>
          {remaining ? 'اعلان بعدی (' + faNumber.format(remaining) + ')' : 'بستن'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
