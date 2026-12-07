<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class DecisionRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'decision' => ['required', 'in:done,canceled'],
            'note' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
