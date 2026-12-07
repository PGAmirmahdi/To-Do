<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class TaskBoardNotification extends Notification
{
    public function __construct(private array $payload) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return $this->payload;
    }
}
