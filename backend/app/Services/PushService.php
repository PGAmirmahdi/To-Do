<?php

namespace App\Services;

use App\Models\PanelDevice;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Kreait\Firebase\Messaging\CloudMessage;
use Kreait\Firebase\Messaging\Notification;
use Kreait\Laravel\Firebase\Facades\Firebase;

class PushService
{
    public function send(PanelDevice $device, string $title, string $body): void
    {
        Firebase::messaging()->send(
            CloudMessage::new()->toToken($device->token)
                ->withNotification(Notification::create($title, $body))
        );
    }

    public function multicast(Collection $userIds, array $payload): void
    {
        if (! config('admin_task_board.push_enabled') || $userIds->isEmpty()) {
            return;
        }

        $message = CloudMessage::new()->withNotification(Notification::create($payload['title'], $payload['body']))
            ->withData(['card_id' => (string) $payload['card_id'], 'type' => $payload['type']]);

        PanelDevice::whereIn('user_id', $userIds)->chunkById(500, function (Collection $devices) use ($message): void {
            try {
                $report = Firebase::messaging()->sendMulticast($message, $devices->pluck('token')->all());
                PanelDevice::whereIn('token_hash', array_map(
                    fn (string $token) => hash('sha256', $token),
                    [...$report->invalidTokens(), ...$report->unknownTokens()],
                ))->delete();
            } catch (\Throwable $exception) {
                Log::warning('Task board push failed', ['error' => $exception::class]);
            }
        });
    }
}
