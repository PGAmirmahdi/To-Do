<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class AccessSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $access = ['board.view', 'board.write', 'users.manage', 'roles.manage'];
        foreach ($access as $name) {
            Permission::findOrCreate($name, 'web');
        }

        Role::findOrCreate('super-admin', 'web')->syncPermissions(Permission::all());
        Role::findOrCreate('manager', 'web')->givePermissionTo('board.view', 'board.write');
        Role::findOrCreate('member', 'web')->givePermissionTo('board.view', 'board.write');
        Role::findOrCreate('viewer', 'web')->givePermissionTo('board.view');

        $boardPermissions = ['board.view', 'board.write'];
        $teamRoles = [
            'cto' => [...$boardPermissions, 'users.manage'],
            'product-manager' => $boardPermissions,
            'frontend-developer' => $boardPermissions,
            'backend-developer' => $boardPermissions,
            'fullstack-developer' => $boardPermissions,
            'qa-engineer' => $boardPermissions,
            'product-designer' => $boardPermissions,
        ];

        foreach ($teamRoles as $name => $permissions) {
            $role = Role::findOrCreate($name, 'web');
            if ($role->wasRecentlyCreated) {
                $role->givePermissionTo($permissions);
            }
        }
    }
}
