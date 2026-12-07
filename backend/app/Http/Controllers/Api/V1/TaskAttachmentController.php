<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Board\AttachmentRequest;
use App\Services\TaskBoardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TaskAttachmentController extends Controller
{
    public function __construct(private TaskBoardService $tasks) {}

    public function store(AttachmentRequest $request, int $cardId): JsonResponse
    {
        return response()->json(['data' => $this->tasks->addAttachments($request->user(), $cardId, $request->validated('files'))], 201);
    }

    public function destroy(Request $request, int $cardId, int $attachmentId): Response
    {
        $this->tasks->removeAttachment($request->user(), $cardId, $attachmentId);

        return response()->noContent();
    }

    public function download(int $cardId, int $attachmentId): StreamedResponse
    {
        return $this->tasks->downloadAttachment($cardId, $attachmentId);
    }
}
