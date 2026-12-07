import type { CSSProperties } from 'react';
import { MdChevronLeft, MdOutlineLock, MdOutlineLockReset, MdOutlineNotificationsActive, MdOutlineSms } from 'react-icons/md';
import styles from './login-flow.module.css';

export const methods = [
  { id: 'sms', title: 'ورود با پیامک', detail: 'دریافت کد شش‌رقمی روی شماره همراه', Icon: MdOutlineSms },
  { id: 'push', title: 'ورود با اعلان', detail: 'ارسال کد به یکی از دستگاه‌های ثبت‌شده', Icon: MdOutlineNotificationsActive },
  { id: 'password', title: 'ورود با رمز عبور', detail: 'استفاده از رمز عبور حساب', Icon: MdOutlineLock },
  { id: 'recovery', title: 'فراموشی یا تعیین رمز', detail: 'تأیید شماره همراه و ثبت رمز جدید', Icon: MdOutlineLockReset },
] as const;
export type LoginMethod = typeof methods[number]['id'];

export function LoginMethods({ onSelect }: { onSelect: (method: LoginMethod) => void }) {
  return <ul className={styles.methods} aria-label="روش‌های ورود">
    {methods.map(({ id, title, detail, Icon }, index) => <li key={id} style={{ '--method-delay': index * 45 + 'ms' } as CSSProperties}>
      <button type="button" className={styles.method} onClick={() => onSelect(id)}>
        <span className={styles.methodIcon} aria-hidden><Icon size={22} /></span>
        <span className={styles.methodCopy}><strong>{title}</strong><small>{detail}</small></span>
        <MdChevronLeft className={styles.methodArrow} size={21} aria-hidden />
      </button>
    </li>)}
  </ul>;
}
