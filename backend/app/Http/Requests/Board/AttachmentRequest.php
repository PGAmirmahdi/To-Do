<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class AttachmentRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'files' => ['required', 'array', 'min:1', 'max:'.config('admin_task_board.attachments.max_files_per_request')],
            'files.*' => ['required', 'file', 'max:'.config('admin_task_board.attachments.max_size_kb'), 'mimes:jpg,jpeg,png,webp,gif,pdf,doc,docx,xls,xlsx,csv,txt,zip,rar'],
        ];
    }
}
