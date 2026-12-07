<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\TeamDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class TeamDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    #[DataProvider('seededAccessLevels')]
    public function test_seeded_accounts_can_log_in_with_their_own_access_levels(
        string $identifier,
        string $role,
        string $passwordKey,
        array $requests,
    ): void {
        $this->configurePasswords();
        $this->seed(TeamDemoSeeder::class);

        $this->login($identifier, config('panel.demo.'.$passwordKey), $role);
        foreach ($requests as [$method, $path, $status, $payload]) {
            $this->json($method, $path, $payload)->assertStatus($status);
        }
    }

    public static function seededAccessLevels(): array
    {
        return [
            'owner' => ['admin', 'super-admin', 'owner_password', [
                ['GET', '/api/v1/role-catalog', 200, []],
            ]],
            'cto' => ['cto', 'cto', 'team_password', [
                ['GET', '/api/v1/users', 200, []],
                ['GET', '/api/v1/role-catalog', 403, []],
            ]],
            'developer' => ['backend', 'backend-developer', 'team_password', [
                ['POST', '/api/v1/task-board/boxes', 201, ['title' => 'Development']],
                ['GET', '/api/v1/users', 403, []],
            ]],
            'viewer' => ['viewer', 'viewer', 'team_password', [
                ['GET', '/api/v1/task-board', 200, []],
                ['POST', '/api/v1/task-board/boxes', 403, ['title' => 'Read-only access']],
            ]],
        ];
    }

    public function test_reseeding_preserves_existing_account_passwords_and_roles(): void
    {
        $this->configurePasswords();
        $this->seed(TeamDemoSeeder::class);
        $user = User::where('email', 'frontend@td.test')->firstOrFail();
        $user->update(['password' => 'CustomizedPassword42']);
        $user->syncRoles('viewer');

        $this->seed(TeamDemoSeeder::class);

        $this->assertDatabaseCount('users', 11);
        $this->login('frontend', 'CustomizedPassword42', 'viewer');
    }

    private function configurePasswords(): void
    {
        config([
            'panel.demo.owner_password' => 'TestingOwnerPassword42',
            'panel.demo.team_password' => 'TestingTeamPassword42',
        ]);
    }

    private function login(string $identifier, string $password, string $role): void
    {
        $this->postJson('/api/v1/auth/password', [
            'identifier' => $identifier.'@td.test',
            'password' => $password,
        ])->assertOk()->assertJsonPath('roles.0', $role);
    }
}
