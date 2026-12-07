import type { CSSProperties } from 'react';
import { MdCheck } from 'react-icons/md';
import { faNumber } from 'src/lib/format';
import styles from './login-flow.module.css';

export default function LoginTimeline({ labels, current, label = 'پیشرفت ورود' }: { labels: string[]; current: number; label?: string }) {
  return <section className={styles.timeline} aria-label={label}>
    <ol className={styles.steps}>
      {labels.map((label, index) => <li key={label} style={{ '--step-index': index } as CSSProperties}
        aria-current={index === current ? 'step' : undefined} data-completed={index < current}>
        <span className={styles.marker} aria-hidden="true">
          {index < current ? <span className={styles.stepCheck}><MdCheck size={18} /></span> : faNumber.format(index + 1)}
        </span>
        <span className={styles.stepLabel}>{label}</span>
      </li>)}
    </ol>
  </section>;
}
