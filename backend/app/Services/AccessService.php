<?php

namespace App\Services;

use App\Models\PanelDevice;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class AccessService
{
    public const OWNER = 'super-admin';

    public const CORE_PERMISSIONS = ['board.view', 'board.write', 'users.manage', 'roles.manage'];

    public function saveUser(User $actor, User $user, array $data): User
    {
        return DB::transaction(function () use ($actor, $user, $data): User {
            if ($user->exists) {
                $user = User::lockForUpdate()->findOrFail($user->id);
                $this->authorizeUser($actor, $user);
            }
            $roles = Role::where('guard_name', 'web')->whereIn('name', $data['roles'])->with('permissions')->get();
            abort_if($roles->contains('name', self::OWNER), 403, 'نقش مدیر اصلی از محیط امن سرور مدیریت می‌شود.');
            $this->authorizePermissions($actor, $roles->pluck('permissions')->flatten()->pluck('name')->unique()->all());
            $newUser = ! $user->exists;
            $user->fill(Arr::only($data, ['name', 'email', 'phone', 'active']));
            if (filled($data['password'] ?? null)) {
                $user->password = $data['password'];
            }
            $revokeSessions = ! $newUser && $user->isDirty(['email', 'phone', 'password', 'active']);
            if ($user->isDirty('email')) {
                $user->forceFill(['google_subject' => null, 'email_verified_at' => null]);
            }
            if ($revokeSessions) {
                $user->forceFill(['remember_token' => null]);
            }
            $user->save();
            $user->syncRoles($roles);
            if ($revokeSessions) {
                DB::table(config('session.table'))->where('user_id', $user->id)->delete();
                PanelDevice::where('user_id', $user->id)->delete();
            }

            return $user;
        });
    }

    public function deleteUser(User $actor, User $user): void
    {
        DB::transaction(function () use ($actor, $user): void {
            $user = User::lockForUpdate()->findOrFail($user->id);
            $this->authorizeUser($actor, $user);
            DB::table(config('session.table'))->where('user_id', $user->id)->delete();
            $user->notifications()->delete();
            $user->delete();
        });
    }

    public function saveRole(User $actor, Role $role, array $data): Role
    {
        if ($role->exists) {
            $this->authorizeRole($actor, $role);
        }
        abort_if($data['name'] === self::OWNER, 403);
        $this->authorizePermissions($actor, $data['permissions']);

        return DB::transaction(function () use ($role, $data): Role {
            $role->fill(['name' => $data['name'], 'guard_name' => 'web'])->save();
            $role->syncPermissions($data['permissions']);

            return $role;
        });
    }

    public function deleteRole(User $actor, Role $role): void
    {
        $this->authorizeRole($actor, $role);
        abort_if($role->users()->exists(), 409, 'ابتدا این نقش را از کاربران آن بردارید.');
        $role->delete();
    }

    public function authorizePermission(User $actor, Permission $permission): void
    {
        abort_if(in_array($permission->name, self::CORE_PERMISSIONS, true), 403, 'این مجوز برای عملکرد اصلی پنل ضروری است.');
        $this->authorizePermissions($actor, [$permission->name]);
    }

    private function authorizeUser(User $actor, User $user): void
    {
        abort_if($user->is($actor) || $user->hasRole(self::OWNER), 403, 'این حساب از مدیریت کاربران تغییر نمی‌کند.');
        $this->authorizePermissions($actor, $user->getAllPermissions()->pluck('name')->all());
    }

    private function authorizeRole(User $actor, Role $role): void
    {
        abort_if($role->name === self::OWNER || $actor->hasRole($role), 403, 'نقش مدیر اصلی و نقش فعال خودتان قابل تغییر نیست.');
        $this->authorizePermissions($actor, $role->permissions->pluck('name')->all());
    }

    private function authorizePermissions(User $actor, array $names): void
    {
        abort_if(! $actor->hasRole(self::OWNER) && array_diff($names, $actor->getAllPermissions()->pluck('name')->all()),
            403, 'فقط مجوزهای در اختیار خودتان را می‌توانید مدیریت کنید.');
    }
}
