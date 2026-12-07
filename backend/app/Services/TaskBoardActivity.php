<?php

namespace App\Services;

use App\Events\AdminTaskBoardUpdated;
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
            DB::afterCommit(function () use ($boardId, $event): void {
                try {
                    event(new AdminTaskBoardUpdated($boardId, $event));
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
                'actor' => $entry->causer?->name, 'created_at' => $entry->created_at?->toISOString(),
            ],
        )->all();
    }
}
