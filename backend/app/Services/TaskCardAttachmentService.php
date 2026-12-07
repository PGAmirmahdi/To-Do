<?php

namespace App\Services;

use App\Models\AdminTaskCard;
use App\Models\AdminTaskCardAttachment;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TaskCardAttachmentService
{
    public function store(AdminTaskCard $card, UploadedFile $file, User $actor, array &$writtenFiles): void
    {
        $disk = config('admin_task_board.attachments.disk');
        $directory = trim(config('admin_task_board.attachments.directory'), '/').'/'.$card->id;
        $path = $file->store($directory, $disk);
        if ($path === false) {
            throw new RuntimeException('ذخیره فایل وظیفه ناموفق بود.');
        }
        $writtenFiles[] = [$disk, $path];

        $card->attachments()->create([
            'disk' => $disk, 'path' => $path, 'uploaded_by' => $actor->id,
            'original_name' => mb_substr(basename(str_replace('\\', '/', $file->getClientOriginalName())), 0, 240),
            'mime_type' => $file->getMimeType(), 'size' => $file->getSize(),
        ]);
    }

    public function removeAfterCommit(AdminTaskCardAttachment $attachment): void
    {
        DB::afterCommit(fn () => $this->removeFile($attachment->disk, $attachment->path));
    }

    public function removeFile(string $disk, string $path): void
    {
        try {
            if (! Storage::disk($disk)->delete($path)) {
                report(new RuntimeException('Unable to delete a task attachment.'));
            }
        } catch (\Throwable $exception) {
            report($exception);
        }
    }

    public function download(AdminTaskCardAttachment $attachment): StreamedResponse
    {
        $storage = Storage::disk($attachment->disk);
        abort_unless($storage->exists($attachment->path), 404);

        return $storage->download($attachment->path, $attachment->original_name, [
            'Content-Type' => 'application/octet-stream',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }
}
