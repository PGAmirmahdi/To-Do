'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FcGoogle } from 'react-icons/fc';
import { MdArrowForward, MdEdit, MdEmail, MdLockOutline, MdPhoneIphone } from 'react-icons/md';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

import { BrandMark } from 'src/components/logo';
import { api, ApiError, post } from 'src/lib/api';
import type { Account } from 'src/lib/account';
import { errorMessage, faNumber, normalizeMobile } from 'src/lib/format';
import LoginArtwork from './LoginArtwork';
import LoginTimeline from './LoginTimeline';
import RememberSwitch from './RememberSwitch';
import { LoginMethods, type LoginMethod } from './login-methods';
import { OtpField } from './otp-field';
import styles from './login-flow.module.css';
import './sign-in.css';

type Stage = 'phone' | 'email' | 'methods' | 'sms' | 'password' | 'push' | 'push-code' | 'recovery' | 'reset';
type Device = { id: string; label: string };

const titles: Record<Stage, string> = {
  phone: 'ورود به پنل مدیریت',
  email: 'ورود با ایمیل و رمز عبور',
  methods: 'روش ورود را انتخاب کنید',
  sms: 'تأیید کد پیامک',
  password: 'ورود با رمز عبور',
  push: 'انتخاب دستگاه',
  'push-code': 'تأیید کد اعلان',
  recovery: 'بازیابی یا تعیین رمز عبور',
  reset: 'رمز عبور جدید را تنظیم کنید',
};

export function SignIn() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>('phone');
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [remember, setRemember] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [code, setCode] = useState('');
  const [grant, setGrant] = useState('');
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [sent, setSent] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [device, setDevice] = useState('');
  const [error, setError] = useState('');
  const [signedIn, setSignedIn] = useState('');
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api<Account>('auth/account', { signal: controller.signal }).then(() => router.replace('/dashboard')).catch((reason) => {
      if (controller.signal.aborted) return;
      if (new URLSearchParams(location.search).has('oauth')) setError('ورود با گوگل کامل نشد. دوباره تلاش کنید.');
      else if (!(reason instanceof ApiError && reason.status === 401)) setError(errorMessage(reason));
      setChecking(false);
    });
    return () => controller.abort();
  }, [router]);

  useEffect(() => {
    if (!deadline) return;
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    const timer = window.setInterval(tick, 300);
    return () => window.clearInterval(timer);
  }, [deadline]);

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch (reason) {
      setError(errorMessage(reason));
      if (reason instanceof ApiError && reason.status === 429 && ['sms', 'push-code', 'recovery'].includes(stage)) {
        setDeadline(Date.now() + 60_000);
        setSeconds(60);
      }
    }
    finally { setBusy(false); }
  }

  function go(next: Stage) {
    setError('');
    setPassword('');
    setConfirmation('');
    setCode('');
    setSent(false);
    setDeadline(0);
    setSeconds(0);
    setGrant('');
    setStage(next);
  }

  async function send(path: string, payload: object) {
    const result = await post<{ retry_after: number }>(path, payload);
    setCode('');
    setSent(true);
    setDeadline(Date.now() + result.retry_after * 1000);
    setSeconds(result.retry_after);
  }

  function selectMethod(method: LoginMethod) {
    go(method);
    if (method === 'sms') void perform(() => send('auth/send', { phone }));
    if (method === 'recovery') void perform(() => send('auth/password/send', { phone }));
    if (method === 'push') void perform(async () => {
      setDevices([]);
      setDevice('');
      const result = await post<{ devices: Device[] }>('auth/push/devices', { phone });
      setDevices(result.devices);
      setDevice(result.devices[0]?.id ?? '');
    });
  }

  async function signIn(path: string, payload: object) {
    const user = await post<Account>(path, { ...payload, remember });
    setSignedIn(user.name.split(/\s+/)[0]);
    window.setTimeout(() => router.replace('/dashboard'), 780);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    void perform(async () => {
      switch (stage) {
        case 'phone': {
          const normalized = normalizeMobile(phone);
          if (!/^09\d{9}$/.test(normalized)) throw new Error('شماره همراه معتبر وارد کنید. برای مثال ۰۹۱۲۱۲۳۴۵۶۷.');
          await post('auth/identify', { phone: normalized });
          setPhone(normalized);
          go('methods');
          break;
        }
        case 'password':
        case 'email':
          await signIn('auth/password', { identifier: stage === 'email' ? email : phone, password });
          break;
        case 'sms':
          if (sent) await signIn('auth/verify', { phone, code });
          else await send('auth/send', { phone });
          break;
        case 'push':
          await send('auth/push/send', { phone, device_id: device });
          setStage('push-code');
          break;
        case 'push-code':
          await signIn('auth/push/verify', { phone, code, device_id: device });
          break;
        case 'recovery':
          if (sent) {
            const result = await post<{ reset_token: string }>('auth/password/verify', { phone, code });
            setGrant(result.reset_token);
            setStage('reset');
          } else await send('auth/password/send', { phone });
          break;
        case 'reset':
          if (confirmation !== password) throw new Error('تکرار رمز عبور باید با رمز جدید یکسان باشد.');
          await post('auth/password/reset', { phone, reset_token: grant, password, password_confirmation: confirmation });
          setResetDone(true);
          go('password');
          break;
      }
    });
  }

  const isCode = sent && ['sms', 'push-code', 'recovery'].includes(stage);
  const isInitial = stage === 'phone' || stage === 'email';
  const step = isInitial ? 0 : stage === 'methods' ? 1 : stage === 'push-code' || stage === 'reset' ? 3 : 2;
  const details = stage === 'push' || stage === 'push-code' ? ['انتخاب دستگاه', 'کد اعلان']
    : stage === 'recovery' || stage === 'reset' ? ['کد بازیابی', 'رمز جدید']
      : stage === 'password' ? ['رمز عبور'] : stage === 'sms' ? ['کد پیامک'] : ['تأیید هویت'];
  const labels = [stage === 'email' ? 'ایمیل' : 'شماره همراه', 'روش ورود', ...details];
  const resend = stage === 'push-code' ? 'auth/push/send' : stage === 'recovery' ? 'auth/password/send' : 'auth/send';
  const submitLabel = stage === 'phone' ? 'ادامه' : stage === 'push' ? 'ارسال کد به این دستگاه'
    : stage === 'reset' ? 'ذخیره رمز عبور' : stage === 'recovery' && sent ? 'تأیید و ادامه'
      : isCode ? 'تأیید و ورود' : stage === 'sms' || stage === 'recovery' ? 'ارسال کد پیامک' : 'ورود به پنل';

  return <div className="auth-layout">
    <div className={styles.flow + ' auth-form-side'}>
      <main className="auth-form">
        <div className="auth-mark"><BrandMark alt="TD" size={104} animated={checking || busy || !!signedIn} /></div>
        {checking ? <section className={styles.sessionCheck} role="status"><h1>در حال بررسی ورود…</h1></section> : <>
          <LoginTimeline labels={labels} current={signedIn ? labels.length : step} />
          <h1 className={styles.heading}>{signedIn ? 'ورود انجام شد' : titles[stage]}</h1>
          {resetDone && stage === 'password' && <Alert severity="success">رمز جدید ذخیره شد. اکنون می‌توانید وارد شوید.</Alert>}
          {error && <Alert className="auth-alert" severity="error">{error}</Alert>}
          {signedIn ? <Alert severity="success">{signedIn} عزیز، خوش آمدید!</Alert> : stage === 'methods' ? <>
            <p className={styles.accountSummary}>شماره همراه <bdi>{phone}</bdi></p>
            <LoginMethods onSelect={selectMethod} />
          </> : <form onSubmit={submit} className={styles.phoneFields + ' auth-fields'} aria-busy={busy}>
            {stage === 'phone' && <label className="auth-input"><span className="auth-label"><MdPhoneIphone size={19} />شماره همراه</span>
              <input name="phone" type="tel" autoComplete="tel" dir="ltr" placeholder="09xxxxxxxxx" maxLength={24} value={phone}
                onChange={(event) => setPhone(event.target.value)} disabled={busy} required />
            </label>}
            {stage === 'email' && <label className="auth-input"><span className="auth-label"><MdEmail size={19} />ایمیل</span>
              <input name="email" type="email" autoComplete="username" dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} disabled={busy} required />
            </label>}
            {['email', 'password', 'reset'].includes(stage) && <label className="auth-input"><span className="auth-label"><MdLockOutline size={19} />{stage === 'reset' ? 'رمز عبور جدید' : 'رمز عبور'}</span>
              <input name="password" type="password" dir="ltr" value={password} onChange={(event) => setPassword(event.target.value)}
                minLength={stage === 'reset' ? 10 : undefined} autoComplete={stage === 'reset' ? 'new-password' : 'current-password'} disabled={busy} required />
            </label>}
            {stage === 'reset' && <label className="auth-input"><span className="auth-label">تکرار رمز عبور</span>
              <input type="password" dir="ltr" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="new-password" disabled={busy} required />
            </label>}
            {stage === 'push' && devices.length > 0 && <TextField label="دستگاه" select value={device} onChange={(event) => setDevice(event.target.value)}>
              {devices.map(({ id, label }) => <MenuItem key={id} value={id}>{label}</MenuItem>)}
            </TextField>}
            {isCode && <><div className={styles.accountSummary}>{stage === 'push-code' ? 'کد به دستگاه انتخاب‌شده فرستاده شد.' : <>شماره همراه <bdi>{phone}</bdi></>}</div>
              <OtpField value={code} onChange={setCode} disabled={busy} invalid={!!error} /></>}
            {isInitial && <RememberSwitch checked={remember} onChange={setRemember} disabled={busy} />}
            {(stage !== 'push' || devices.length > 0) && <Button type="submit" className="auth-submit" variant="contained"
              disabled={busy || (isCode && code.length !== 6) || (stage === 'push' && !device)}>
              {busy ? 'در حال پردازش…' : submitLabel}
            </Button>}
            {stage === 'phone' && <Box className={styles.oauth}>
              <div className={styles.oauthDivider}>یا ورود با</div>
              <Box className="auth-alternatives">
                <Button type="button" variant="outlined" className={styles.oauthButton} disabled={busy}
                  onClick={() => void perform(async () => { const result = await post<{ url: string }>('auth/google/start', { remember }); window.location.assign(result.url); })}>
                  <FcGoogle size={20} aria-hidden />ورود با Google
                </Button>
                <Button type="button" variant="outlined" className={styles.oauthButton} disabled={busy} onClick={() => go('email')}>
                  <MdEmail size={19} aria-hidden />ورود با ایمیل
                </Button>
              </Box>
            </Box>}
            {!isInitial && <div className="auth-step-links">
              <button type="button" className={styles.backToMethods} disabled={busy} onClick={() => go('methods')}>
                <span className={styles.backToMethodsIcon}><MdArrowForward size={18} /></span>روش‌های ورود
              </button>
              {isCode && <Button type="button" disabled={busy || seconds > 0} onClick={() => void perform(() => send(resend, { phone, device_id: device }))}>
                {seconds > 0 ? 'ارسال دوباره (' + faNumber.format(seconds) + ')' : 'ارسال دوباره کد'}
              </Button>}
            </div>}
          </form>}
          {stage !== 'phone' && !signedIn && <button className={styles.method + ' ' + styles.editPhone + ' auth-back'} type="button" disabled={busy}
            onClick={() => go('phone')}><span className={styles.methodIcon}><MdEdit size={22} /></span>
            <span className={styles.methodCopy}><strong>{stage === 'email' ? 'ورود با شماره همراه' : 'ویرایش شماره همراه'}</strong></span>
          </button>}
        </>}
      </main>
    </div>
    <LoginArtwork />
  </div>;
}
