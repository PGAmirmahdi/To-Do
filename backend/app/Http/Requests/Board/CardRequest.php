<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class CardRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => [$this->isMethod('POST') ? 'required' : 'sometimes', 'required', 'string', 'max:180'],
            'description' => ['nullable', 'string', 'max:2000'],
            'assignee_ids' => ['nullable', 'array', 'max:250'],
            'assignee_ids.*' => ['integer', 'distinct', 'min:1'],
        ];
    }
}
