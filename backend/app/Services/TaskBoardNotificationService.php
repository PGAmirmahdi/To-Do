<?php

namespace App\Services;

use App\Models\AdminTaskCard;
use App\Models\User;
use App\Notifications\TaskBoardNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class TaskBoardNotificationService
{
    public function __construct(private PushService $push) {}

    public function assigned(AdminTaskCard $card, array $userIds, User $actor): void
    {
        $this->deliver($card, User::whereIn('id', $userIds), $actor, [
            'type' => 'admin_task_assigned',
            'title' => 'وظیفه جدید',
            'body' => "کاربر «{$actor->name}» وظیفه «{$card->title}» را به شما تخصیص داد.",
        ]);
    }

    public function statusChanged(AdminTaskCard $card, string $previousStatus, User $actor): void
    {
        if ($previousStatus === $card->status) {
            return;
        }

        $labels = ['pending' => 'در انتظار', 'done' => 'انجام‌شده', 'canceled' => 'لغوشده'];
        $this->deliver($card, User::permission('board.view'), $actor, [
            'type' => 'admin_task_status_changed',
            'title' => 'به‌روزرسانی وضعیت وظیفه',
            'body' => "کاربر «{$actor->name}» وضعیت «{$card->title}» را از «{$labels[$previousStatus]}» به «{$labels[$card->status]}» تغییر داد.",
            'status' => $card->status,
            'previous_status' => $previousStatus,
        ]);
    }

    private function deliver(AdminTaskCard $card, Builder $recipients, User $actor, array $payload): void
    {
        $payload += ['card_id' => $card->id, 'box_id' => $card->box_id, 'actor_id' => $actor->id, 'actor_name' => $actor->name];

        $recipients->where('active', true)->whereKeyNot($actor->id)->chunkById(250, function ($users) use ($payload): void {
            Notification::send($users, new TaskBoardNotification($payload));
            if (config('admin_task_board.push_enabled')) {
                $userIds = $users->modelKeys();
                DB::afterCommit(fn () => defer(fn () => $this->push->multicast(collect($userIds), $payload)));
            }
        });
    }
}
