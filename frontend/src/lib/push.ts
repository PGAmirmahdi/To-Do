import { post } from './api';

const settings = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY;

export const pushConfigured = !!(Object.values(settings).every(Boolean) && vapidKey);

export async function enablePush() {
  if (!pushConfigured || !('Notification' in window) || !('serviceWorker' in navigator)) {
    throw new Error('اعلان دستگاه در این مرورگر در دسترس نیست.');
  }
  if (await Notification.requestPermission() !== 'granted') {
    throw new Error('دسترسی اعلان در مرورگر داده نشد.');
  }
  const [{ getApp, getApps, initializeApp }, { getMessaging, getToken, isSupported }] = await Promise.all([
    import('@firebase/app'), import('@firebase/messaging'),
  ]);
  if (!await isSupported()) throw new Error('این مرورگر از اعلان دستگاه پشتیبانی نمی‌کند.');

  const app = getApps().length ? getApp() : initializeApp(settings);
  await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  const serviceWorkerRegistration = await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration });
  if (!token) throw new Error('ثبت این دستگاه انجام نشد.');
  const label = navigator.userAgent.match(/(Edg|Firefox|Chrome|Safari)\//)?.[1] ?? 'مرورگر';
  await post('push-devices', { label, token });
}
