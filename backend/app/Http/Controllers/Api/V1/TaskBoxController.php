<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Board\BoxRequest;
use App\Http\Requests\Board\ReorderBoxesRequest;
use App\Services\TaskBoardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class TaskBoxController extends Controller
{
    public function __construct(private TaskBoardService $tasks) {}

    public function store(BoxRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->tasks->storeBox($request->user(), $request->validated())], 201);
    }

    public function update(BoxRequest $request, int $boxId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->updateBox($request->user(), $boxId, $request->validated())], 200);
    }

    public function destroy(Request $request, int $boxId): Response
    {
        $this->tasks->deleteBox($request->user(), $boxId);

        return response()->noContent();
    }

    public function reorder(ReorderBoxesRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->tasks->reorderBoxes($request->user(), $request->validated('boxes'))], 200);
    }
}
