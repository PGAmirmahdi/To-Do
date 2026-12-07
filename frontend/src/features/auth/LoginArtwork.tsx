import CheckRounded from '@mui/icons-material/CheckRounded';
import ViewKanbanOutlined from '@mui/icons-material/ViewKanbanOutlined';
import styles from './login-artwork.module.css';

const stages = [
  { id: 'todo', label: 'در انتظار', task: 'آماده‌سازی طرح' },
  { id: 'progress', label: 'در حال انجام', task: 'پیاده‌سازی پنل' },
  { id: 'done', label: 'انجام‌شده', task: 'تنظیم دسترسی‌ها' },
] as const;

export default function LoginArtwork() {
  return (
    <div className={styles.panel} aria-hidden="true">
      <div className={styles.halo} />
      <div className={styles.scene}>
        <div className={styles.board}>
          <div className={styles.heading}>
            <span className={styles.boardIcon}>
              <ViewKanbanOutlined fontSize="inherit" />
            </span>
            <span>برد وظایف تیم</span>
            <span className={styles.windowDots} />
          </div>

          <div className={styles.columns}>
            {stages.map(({ id, label, task }) => (
              <div className={styles.lane} data-stage={id} key={id}>
                <div className={styles.laneHeading}>
                  <span className={styles.status} />
                  <span>{label}</span>
                </div>
                <div className={styles.task}>
                  <span>{task}</span>
                  <span className={styles.taskLine} />
                </div>
              </div>
            ))}

            <div className={styles.track}>
              <div className={styles.movingCard}>
                <span className={styles.taskIcon}>
                  <CheckRounded className={styles.check} fontSize="inherit" />
                </span>
                <span className={styles.movingLabel}>بررسی نهایی</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
