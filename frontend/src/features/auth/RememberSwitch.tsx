'use client';

import { MdBookmarkBorder, MdCheck } from 'react-icons/md';
import styles from './login-flow.module.css';

export default function RememberSwitch({ checked, onChange, disabled }: {
  checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean;
}) {
  return <button type="button" className={styles.remember} role="switch" aria-checked={checked} disabled={disabled}
    aria-label="مرا به خاطر بسپار" aria-describedby="resume-remember-description" onClick={() => onChange(!checked)}>
    <span className={styles.rememberCopy}>
      <strong>مرا به خاطر بسپار</strong>
      <small id="resume-remember-description">نشست این دستگاه تا ۳۰ روز فعال می‌ماند.</small>
    </span>
    <span className={styles.rememberTrack} aria-hidden="true">
      <span className={styles.rememberKnob}><MdBookmarkBorder size={16} /><MdCheck size={16} /></span>
    </span>
  </button>;
}
