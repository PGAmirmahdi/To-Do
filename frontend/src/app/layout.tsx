import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import 'src/global.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'پنل مدیریت وظایف', template: '%s | پنل وظایف' },
  description: 'برد وظایف، فعالیت‌ها و مدیریت اعضای تیم',
  icons: { icon: '/favicon.ico?v=td' },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fa" dir="rtl"><body><Providers>{children}</Providers></body></html>;
}
