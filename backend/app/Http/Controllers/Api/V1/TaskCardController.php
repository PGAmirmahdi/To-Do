<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Board\CardRequest;
use App\Http\Requests\Board\DecisionNoteRequest;
use App\Http\Requests\Board\DecisionRequest;
use App\Http\Requests\Board\ReorderCardsRequest;
use App\Services\TaskBoardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class TaskCardController extends Controller
{
    public function __construct(private TaskBoardService $tasks) {}

    public function show(Request $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->showCard($request->user(), $cardId)], 200);
    }

    public function store(CardRequest $request, int $boxId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->storeCard($request->user(), $boxId, $request->validated())], 201);
    }

    public function update(CardRequest $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->updateCard($request->user(), $cardId, $request->validated())], 200);
    }

    public function destroy(Request $request, int $cardId): Response
    {
        $this->tasks->deleteCard($request->user(), $cardId);

        return response()->noContent();
    }

    public function archive(Request $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->archive($request->user(), $cardId, true)], 200);
    }

    public function restore(Request $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->archive($request->user(), $cardId, false)], 200);
    }

    public function decide(DecisionRequest $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->decide($request->user(), $cardId, $request->validated('decision'), $request->validated('note'))], 200);
    }

    public function reopen(Request $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->decide($request->user(), $cardId, 'pending')], 200);
    }

    public function readNote(Request $request, int $cardId, string $noteId): Response
    {
        $this->tasks->readNote($request->user(), $cardId, $noteId);

        return response()->noContent();
    }

    public function updateNote(DecisionNoteRequest $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->updateDecisionNote($request->user(), $cardId, $request->validated('note'))], 200);
    }

    public function reorder(ReorderCardsRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->tasks->reorderCards($request->user(), $request->validated('cards'))], 200);
    }
}
