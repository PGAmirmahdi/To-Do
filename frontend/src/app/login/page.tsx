import type { Metadata } from 'next';
import { SignIn } from 'src/features/auth/sign-in';

export const metadata: Metadata = { title: 'ورود' };

export default function LoginPage() {
  return <SignIn />;
}
