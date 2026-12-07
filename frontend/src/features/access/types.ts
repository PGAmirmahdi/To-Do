import type { Account } from 'src/lib/account';

export type Permission = { id: number; name: string };
export type Role = { id: number; name: string; permissions: Permission[] };
export type ManagedUser = Account & { active: boolean };
export type Page<T> = { data: T[]; total: number; current_page: number; last_page: number };
