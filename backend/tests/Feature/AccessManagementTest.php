<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AccessSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccessManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_owner_can_manage_users_roles_and_permissions(): void
    {
        $this->seed(AccessSeeder::class);
        $owner = User::factory()->create()->assignRole('super-admin');
        $this->actingAs($owner);
        $permission = $this->postJson('/api/v1/permissions', ['name' => 'tasks.review'])->assertCreated()->json('data.id');
        $role = $this->postJson('/api/v1/roles', ['name' => 'reviewer', 'permissions' => ['board.view', 'tasks.review']])
            ->assertCreated()->json('data.id');
        $user = $this->postJson('/api/v1/users', [
            'name' => 'New reviewer', 'phone' => '09120000000', 'active' => true, 'roles' => ['reviewer'],
        ])->assertCreated()->json('data.id');
        $this->getJson('/api/v1/users?filter[name]=reviewer')->assertOk()->assertJsonPath('total', 1);
        $this->deleteJson('/api/v1/roles/'.$role)->assertConflict();
        $this->deleteJson('/api/v1/users/'.$user)->assertNoContent();
        $this->deleteJson('/api/v1/roles/'.$role)->assertNoContent();
        $this->deleteJson('/api/v1/permissions/'.$permission)->assertNoContent();
    }

    public function test_user_manager_cannot_grant_privileges_they_do_not_have(): void
    {
        $this->seed(AccessSeeder::class);
        $actor = User::factory()->create()->givePermissionTo('users.manage');
        $this->actingAs($actor)->postJson('/api/v1/users', [
            'name' => 'Escalation', 'email' => 'name@example.test', 'active' => true, 'roles' => ['super-admin'],
        ])->assertForbidden();
        $this->actingAs($actor)->postJson('/api/v1/users', [
            'name' => 'Escalation', 'email' => 'name@example.test', 'active' => true, 'roles' => ['member'],
        ])->assertForbidden();
    }
}
