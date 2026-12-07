import { useId, useState, type CSSProperties } from 'react';
import { MdPin } from 'react-icons/md';
import { latinDigits } from 'src/lib/format';

import './otp-fields.css';

export function OtpField({ value, onChange, disabled, invalid }: {
  value: string; onChange: (code: string) => void; disabled: boolean; invalid: boolean;
}) {
  const id = useId();
  const [focus, setFocus] = useState(false);
  const cells = [0, 1, 2, 3, 4, 5];

  return <div className="resume-otp-reveal">
    <div className="resume-otp-content">
      <label htmlFor={id} className="auth-label"><MdPin size={19} />کد تأیید شش‌رقمی</label>
      <div className="resume-otp-grid" dir="ltr" data-invalid={invalid}>
        <input
          id={id} className="resume-otp-input" autoFocus autoComplete="one-time-code"
          inputMode="numeric" aria-invalid={invalid} value={value} disabled={disabled}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          onChange={({ target }) => onChange(latinDigits(target.value).replace(/\D/g, '').slice(0, 6))}
        />
        {cells.map((index) => <div key={index} aria-hidden className="resume-otp-cell"
          data-active={focus && Math.min(value.length, 5) === index} data-filled={!!value[index]}
          style={{ '--otp-index': index } as CSSProperties}>
          <span className="resume-otp-digit">{value[index]}</span>
        </div>)}
      </div>
    </div>
  </div>;
}
