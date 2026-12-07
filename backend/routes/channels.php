<?php

use App\Models\AdminTaskBoard;
use App\Models\User;
use App\Services\TaskBoardService;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('panel.online', fn (User $user): array|false => $user->active
    ? ['id' => $user->id, 'name' => $user->name, 'avatar_index' => $user->avatar_index]
    : false, ['guards' => ['web']]);

Broadcast::channel('admin.task-board.{id}', function (User $user, int $id): array|false {
    if (! $user->active || ! $user->can('board.view') || ! AdminTaskBoard::whereKey($id)->where('slug', TaskBoardService::SLUG)->exists()) {
        return false;
    }

    return [
        'id' => $user->id,
        'name' => $user->name,
        'avatar_index' => $user->avatar_index,
        'can_write' => $user->can('board.write'),
    ];
}, ['guards' => ['web']]);
