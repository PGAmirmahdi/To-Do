<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class DecisionNoteRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'note' => ['required', 'string', 'max:2000'],
        ];
    }
}
