import type { Metadata } from 'next';
import { RolesView } from 'src/features/access/roles-view';

export const metadata: Metadata = { title: 'نقش‌ها و دسترسی‌ها' };
export default function RolesPage() { return <RolesView />; }
