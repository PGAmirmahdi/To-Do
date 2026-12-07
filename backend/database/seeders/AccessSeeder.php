<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class AccessSeeder extends Seeder
{
    public function run(): void
    {
        $access = ['board.view', 'board.write', 'users.manage', 'roles.manage'];
        foreach ($access as $name) {
            Permission::findOrCreate($name, 'web');
        }

        Role::findOrCreate('super-admin', 'web')->syncPermissions(Permission::all());
        Role::findOrCreate('manager', 'web')->givePermissionTo('board.view', 'board.write');
        Role::findOrCreate('member', 'web')->givePermissionTo('board.view', 'board.write');
        Role::findOrCreate('viewer', 'web')->givePermissionTo('board.view');
    }
}
