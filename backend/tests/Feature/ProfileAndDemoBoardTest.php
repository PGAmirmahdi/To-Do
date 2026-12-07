<?php

namespace Tests\Feature;

use App\Models\AdminTaskCard;
use App\Models\User;
use Database\Seeders\DemoTaskBoardSeeder;
use Database\Seeders\TeamDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfileAndDemoBoardTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_user_can_change_their_own_name_and_photo(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $this->patchJson('/api/v1/auth/profile', ['name' => 'آوا رضایی'])->assertUnauthorized();
        $this->actingAs($user)->patchJson('/api/v1/auth/profile', [
            'name' => 'آوا رضایی',
            'avatar_index' => 4,
            'id' => $other->id,
            'email' => $other->email,
            'roles' => ['super-admin'],
        ])->assertOk()->assertJsonPath('name', 'آوا رضایی')
            ->assertJsonPath('avatar_index', 4)
            ->assertJsonPath('email', $user->email)
            ->assertJsonCount(0, 'roles');

        $this->getJson('/api/v1/auth/account')->assertOk()->assertJsonPath('avatar_index', 4);
        $this->patchJson('/api/v1/auth/profile', ['avatar_index' => 26])
            ->assertUnprocessable()->assertJsonValidationErrors('avatar_index');
        $this->assertSame(4, $user->fresh()->avatar_index);
        $this->assertSame($other->name, $other->fresh()->name);
    }

    public function test_demo_cards_are_assigned_to_column_members_and_seeding_keeps_an_existing_board(): void
    {
        config([
            'panel.demo.owner_password' => 'TestingOwnerPassword42',
            'panel.demo.team_password' => 'TestingTeamPassword42',
        ]);
        $this->seed(TeamDemoSeeder::class);
        $this->seed(DemoTaskBoardSeeder::class);

        $owner = User::where('email', 'admin@td.test')->firstOrFail();
        $response = $this->actingAs($owner)->getJson('/api/v1/task-board')->assertOk()
            ->assertJsonPath('data.summary.cards', 20)
            ->assertJsonPath('data.summary.done', 4);

        $assignedIds = [];
        foreach ($response->json('data.boxes') as $box) {
            $memberIds = array_column($box['members'], 'id');
            foreach ($box['cards'] as $card) {
                $assignee = $card['assignees'][0];
                $this->assertContains($assignee['id'], $memberIds);
                $this->assertGreaterThanOrEqual(1, $assignee['avatar_index']);
                $this->assertStringContainsString(' ', $assignee['name']);
                $assignedIds[] = $assignee['id'];
            }
        }

        $this->assertCount(10, array_unique($assignedIds));
        $this->assertSame('آرمان نادری', $owner->name);
        $card = AdminTaskCard::firstOrFail();
        $card->update(['title' => 'عنوان اصلاح‌شده']);
        $this->seed(DemoTaskBoardSeeder::class);
        $this->assertDatabaseCount('admin_task_cards', 20);
        $this->assertSame('عنوان اصلاح‌شده', $card->fresh()->title);
    }
}
