import type { ReactNode } from 'react';
import { DashboardLayout } from 'src/layouts/dashboard';

export default function PanelLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
