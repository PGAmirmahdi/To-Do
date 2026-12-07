<?php

namespace App\Services;

use App\Events\AdminTaskBoardUpdated;
use App\Models\AdminTaskCard;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Models\Activity;

class TaskBoardActivity
{
    public function record(int $boardId, User $actor, string $event, Model $subject, array $properties = []): void
    {
        activity('task-board')->causedBy($actor)->performedOn($subject)->event($event)
            ->withProperties($properties + ['title' => $subject->title, 'board_id' => $boardId])->log($event);

        if (! in_array(config('broadcasting.default'), [null, 'null'], true)) {
            $update = new AdminTaskBoardUpdated(
                $boardId,
                $event,
                $actor->id,
                $subject instanceof AdminTaskCard ? $subject->id : null,
                $properties['status'] ?? null,
            );
            DB::afterCommit(function () use ($update): void {
                try {
                    event($update);
                } catch (\Throwable $exception) {
                    report($exception);
                }
            });
        }
    }

    public function timeline(int $limit = 20): array
    {
        return Activity::inLog('task-board')->with('causer')->latest('id')->limit($limit)->get()->map(
            fn (Activity $entry) => [
                'id' => $entry->id, 'event' => $entry->event, 'title' => $entry->getExtraProperty('title'),
                'actor' => $entry->causer?->name,
                'actor_avatar_index' => $entry->causer?->avatar_index,
                'status' => $entry->getExtraProperty('status'),
                'created_at' => $entry->created_at?->toISOString(),
            ],
        )->all();
    }
}
