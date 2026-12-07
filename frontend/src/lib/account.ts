export type Account = {
  id: number;
  name: string;
  avatar_index: number | null;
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
  'super-admin': 'مدیر اصلی',
  cto: 'مدیر فنی (CTO)',
  manager: 'مدیر پروژه',
  'product-manager': 'مدیر محصول',
  'frontend-developer': 'برنامه‌نویس فرانت‌اند',
  'backend-developer': 'برنامه‌نویس بک‌اند',
  'fullstack-developer': 'برنامه‌نویس فول‌استک',
  'qa-engineer': 'کارشناس تضمین کیفیت',
  'product-designer': 'طراح محصول',
  member: 'عضو تیم',
  viewer: 'مشاهده‌گر',
};
