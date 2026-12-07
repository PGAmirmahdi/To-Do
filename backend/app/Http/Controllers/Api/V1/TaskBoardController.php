<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Board\BoardFilterRequest;
use App\Services\TaskBoardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskBoardController extends Controller
{
    public function __construct(private TaskBoardService $tasks) {}

    public function index(BoardFilterRequest $request): JsonResponse
    {
        return response()->json([
            'data' => $this->tasks->show($request->user(), $request->validated()),
            'users' => $this->tasks->people(null),
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->tasks->people($request->validate(['search' => 'nullable|string|max:100'])['search'] ?? null)]);
    }
}
