<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class BoardFilterRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'search' => ['nullable', 'string', 'max:180'],
            'archive' => ['nullable', 'in:active,only,with'],
            'status' => ['nullable', 'array', 'max:3'],
            'status.*' => ['in:pending,done,canceled'],
            'user_ids' => ['nullable', 'array', 'max:250'],
            'user_ids.*' => ['integer', 'min:1'],
        ];
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('status'))) {
            $this->merge(['status' => array_filter(explode(',', $this->input('status')))]);
        }
        $ids = $this->input('user_ids', $this->input('assignee_id', $this->input('user_id')));
        if (is_string($ids)) {
            $ids = explode(',', $ids);
        }
        if ($ids !== null) {
            $this->merge(['user_ids' => $ids]);
        }
        if (! $this->filled('archive') && $this->boolean('archived')) {
            $this->merge(['archive' => 'only']);
        }
    }
}
