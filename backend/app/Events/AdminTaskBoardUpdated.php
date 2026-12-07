<?php

namespace App\Events;

use Illuminate\Broadcasting\PresenceChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;

class AdminTaskBoardUpdated implements ShouldBroadcastNow
{
    public function __construct(private int $boardId, private string $event) {}

    public function broadcastOn(): PresenceChannel
    {
        return new PresenceChannel('admin.task-board.'.$this->boardId);
    }

    public function broadcastAs(): string
    {
        return 'task-board.updated';
    }

    public function broadcastWith(): array
    {
        return ['board_id' => $this->boardId, 'type' => $this->event, 'occurred_at' => now()->toISOString()];
    }
}
