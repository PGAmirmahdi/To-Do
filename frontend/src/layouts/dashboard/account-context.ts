'use client';

import { createContext, useContext } from 'react';
import type { Account } from 'src/lib/account';

export const AccountContext = createContext<Account | null>(null);

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error('Missing panel account');
  return account;
}
