<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AdminTaskBox;
use App\Models\AdminTaskCard;
use App\Services\TaskBoardActivity;
use App\Services\TaskBoardService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Activitylog\Models\Activity;

class DashboardController extends Controller
{
    public function __invoke(Request $request, TaskBoardActivity $activity): JsonResponse
    {
        $boxes = AdminTaskBox::whereHas('board', fn (Builder $board) => $board->where('slug', TaskBoardService::SLUG));
        $cards = AdminTaskCard::whereIn('box_id', (clone $boxes)->select('id'));
        $active = (clone $cards)->whereNull('archived_at');
        $statuses = (clone $active)->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');
        $myCards = (clone $active)->where('status', 'pending')
            ->whereHas('assignees', fn (Builder $query) => $query->whereKey($request->user()->id))
            ->with('box:id,title')->latest('updated_at')->limit(6)->get(['id', 'box_id', 'title', 'updated_at']);
        $today = now()->setTimezone('Asia/Tehran')->startOfDay();
        $days = collect(range(6, 0))->map(fn (int $offset) => $today->copy()->subDays($offset));
        $events = Activity::inLog('task-board')->where('created_at', '>=', $days->first()->copy()->utc())
            ->get(['created_at', 'event'])
            ->groupBy(fn (Activity $event) => $event->created_at->copy()->setTimezone('Asia/Tehran')->toDateString());

        return response()->json([
            'summary' => [
                'boxes' => $boxes->count(), 'cards' => $statuses->sum(), 'pending' => (int) $statuses->get('pending', 0),
                'done' => (int) $statuses->get('done', 0), 'canceled' => (int) $statuses->get('canceled', 0),
                'archived' => (clone $cards)->whereNotNull('archived_at')->count(),
            ],
            'days' => $days->map(fn ($day) => [
                'date' => $day->toDateString(),
                'created' => $events->get($day->toDateString(), collect())->where('event', 'card.created')->count(),
                'completed' => $events->get($day->toDateString(), collect())->where('event', 'card.decided')->count(),
            ]),
            'timeline' => $activity->timeline(),
            'my_cards' => $myCards,
        ]);
    }
}
