import type { Metadata } from 'next';
import { Dashboard } from 'src/features/dashboard/dashboard';

export const metadata: Metadata = { title: 'داشبورد' };

export default function DashboardPage() { return <Dashboard />; }
