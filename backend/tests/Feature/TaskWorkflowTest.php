<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AccessSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TaskWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_task_workflow_updates_assignments_notifications_and_the_activity_timeline(): void
    {
        $this->seed(AccessSeeder::class);
        $owner = User::factory()->create()->assignRole('manager');
        $assignee = User::factory()->create(['avatar_index' => 7])->assignRole('member');
        $second = User::factory()->create()->assignRole('member');
        $viewer = User::factory()->create()->assignRole('viewer');
        $this->getJson('/api/v1/task-board')->assertUnauthorized();
        $this->actingAs($viewer)->postJson('/api/v1/task-board/boxes', ['title' => 'Denied'])->assertForbidden();

        $this->actingAs($owner);
        $firstBox = $this->postJson('/api/v1/task-board/boxes', [
            'title' => 'Backlog', 'user_ids' => [$owner->id, $assignee->id, $viewer->id],
        ])->assertCreated()->assertJsonCount(2, 'data.members')->json('data.id');
        $secondBox = $this->postJson('/api/v1/task-board/boxes', [
            'title' => 'Active', 'user_ids' => [$owner->id, $second->id],
        ])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/task-board/boxes/reorder', ['boxes' => [
            ['id' => $secondBox, 'sort_order' => 1], ['id' => $firstBox, 'sort_order' => 2],
        ]])->assertOk()->assertJsonPath('data.boxes.0.id', $secondBox);

        $card = $this->postJson("/api/v1/task-board/boxes/{$firstBox}/cards", [
            'title' => 'Report', 'assignee_ids' => [$assignee->id],
        ])->assertCreated()->assertJsonPath('data.status', 'pending')->json('data.id');
        $path = '/api/v1/task-board/cards/'.$card;
        $this->assertSame('admin_task_assigned', $assignee->unreadNotifications()->first()->data['type']);
        $this->postJson($path.'/decision', ['decision' => 'done'])->assertForbidden();

        $this->actingAs($assignee)->postJson($path.'/decision', ['decision' => 'done', 'note' => 'Reviewed'])
            ->assertOk()->assertJsonPath('data.status', 'done')->assertJsonPath('data.decision_note.text', 'Reviewed');
        $this->assertNotNull($viewer->notifications()->where('data->type', 'admin_task_status_changed')->first());
        $this->getJson('/api/v1/task-board?status=done&search=Report')->assertOk()->assertJsonPath('data.summary.done', 1);
        $this->getJson('/api/v1/task-board?search='.$card)->assertOk()->assertJsonPath('data.summary.cards', 1);
        $this->actingAs($viewer)->getJson('/api/v1/dashboard')->assertOk()->assertJsonPath('summary.done', 1)
            ->assertJsonPath('timeline.0.event', 'card.decided')
            ->assertJsonPath('timeline.0.status', 'done')
            ->assertJsonPath('timeline.0.actor', $assignee->name)
            ->assertJsonPath('timeline.0.actor_avatar_index', 7);
        $this->actingAs($assignee);
        $this->postJson($path.'/reopen')->assertOk()->assertJsonPath('data.status', 'pending');
        $this->postJson('/api/v1/task-board/cards/reorder', ['cards' => [['id' => $card, 'box_id' => $secondBox, 'sort_order' => 1]]])
            ->assertForbidden();

        $this->actingAs($owner)->postJson('/api/v1/task-board/cards/reorder', ['cards' => [['id' => $card, 'box_id' => $secondBox, 'sort_order' => 1]]])
            ->assertOk()->assertJsonPath('data.boxes.0.cards.0.id', $card);
        $this->assertSame('admin_task_assigned', $second->unreadNotifications()->where('data->type', 'admin_task_assigned')->first()->data['type']);

        $this->postJson($path.'/archive')->assertOk()->assertJsonPath('data.is_archived', true);
        $this->getJson('/api/v1/task-board?archive=only')->assertOk()->assertJsonPath('data.summary.archived', 1);
        $this->postJson($path.'/restore')->assertOk()->assertJsonPath('data.is_archived', false);
        $this->getJson('/api/v1/notifications/unread-count')->assertOk()->assertJsonPath('count', 2);
        $this->postJson('/api/v1/notifications/read-all')->assertNoContent();
        $this->getJson('/api/v1/notifications/unread-count')->assertOk()->assertJsonPath('count', 0);
    }

    public function test_attachment_belongs_to_its_card_and_is_downloadable_only_by_board_members(): void
    {
        $this->seed(AccessSeeder::class);
        $owner = User::factory()->create()->assignRole('manager');
        Storage::fake('local');
        $this->actingAs($owner);
        $box = $this->postJson('/api/v1/task-board/boxes', ['title' => 'Inbox', 'user_ids' => [$owner->id]])->assertCreated()->json('data.id');
        $card = $this->postJson("/api/v1/task-board/boxes/{$box}/cards", ['title' => 'Attachment'])->assertCreated()->json('data.id');
        $uploaded = $this->post("/api/v1/task-board/cards/{$card}/attachments", [
            'files' => [UploadedFile::fake()->createWithContent('test.txt', 'sample')],
        ], ['Accept' => 'application/json'])->assertCreated()->json('data.attachments.0');

        $this->get($uploaded['url'])->assertOk()->assertDownload('test.txt');
        $this->actingAs(User::factory()->create())->getJson($uploaded['url'])->assertForbidden();
        $this->actingAs($owner)->deleteJson($uploaded['url'])->assertNoContent();
        $this->getJson($uploaded['url'])->assertNotFound();
    }

    public function test_only_the_decision_author_can_add_a_note_after_recording_the_result(): void
    {
        $this->seed(AccessSeeder::class);
        $author = User::factory()->create()->assignRole('manager');
        $colleague = User::factory()->create()->assignRole('member');
        $this->actingAs($author);
        $box = $this->postJson('/api/v1/task-board/boxes', [
            'title' => 'Review', 'user_ids' => [$author->id, $colleague->id],
        ])->assertCreated()->json('data.id');
        $card = $this->postJson("/api/v1/task-board/boxes/{$box}/cards", [
            'title' => 'Review notes', 'assignee_ids' => [$author->id, $colleague->id],
        ])->assertCreated()->json('data.id');
        $path = '/api/v1/task-board/cards/'.$card;

        $this->patchJson($path.'/decision-note', ['note' => 'Before result'])->assertForbidden();
        $this->postJson($path.'/decision', ['decision' => 'done'])->assertOk()
            ->assertJsonPath('data.can_edit_decision_note', true);
        $this->actingAs($colleague)->patchJson($path.'/decision-note', ['note' => 'Another author'])->assertForbidden();
        $this->actingAs($author)->patchJson($path.'/decision-note', ['note' => ''])->assertUnprocessable()
            ->assertJsonValidationErrors('note');
        $this->patchJson($path.'/decision-note', ['note' => 'Verified after completion'])->assertOk()
            ->assertJsonPath('data.status', 'done')
            ->assertJsonPath('data.decision_note.text', 'Verified after completion');
        $this->actingAs($colleague)->getJson($path)->assertOk()
            ->assertJsonPath('data.decision_note.text', 'Verified after completion')
            ->assertJsonPath('data.decision_note.is_read', false);
        $this->actingAs($author)->postJson($path.'/reopen')->assertOk()
            ->assertJsonPath('data.decision_note', null)
            ->assertJsonPath('data.can_edit_decision_note', false);
    }
}
