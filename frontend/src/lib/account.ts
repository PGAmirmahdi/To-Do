export type Account = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  roles: string[];
  permissions: string[];
  google_linked: boolean;
};

export const permissionNames: Record<string, string> = {
  'board.view': 'مشاهده برد و داشبورد',
  'board.write': 'مدیریت ستون و وظیفه',
  'users.manage': 'مدیریت کاربران',
  'roles.manage': 'مدیریت نقش‌ها و مجوزها',
};

export const roleNames: Record<string, string> = {
  'super-admin': 'مدیر اصلی', manager: 'مدیر', member: 'عضو تیم', viewer: 'مشاهده‌گر',
};
