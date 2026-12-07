<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class BoxRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title' => [$this->isMethod('POST') ? 'required' : 'sometimes', 'required', 'string', 'max:120'],
            'user_ids' => ['nullable', 'array', 'max:250'],
            'user_ids.*' => ['integer', 'distinct', 'min:1'],
        ];
    }
}
