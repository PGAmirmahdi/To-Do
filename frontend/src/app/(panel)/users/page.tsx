import type { Metadata } from 'next';
import { UsersView } from 'src/features/access/users-view';

export const metadata: Metadata = { title: 'کاربران' };
export default function UsersPage() { return <UsersView />; }
