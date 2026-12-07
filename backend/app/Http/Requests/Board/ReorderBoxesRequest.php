<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class ReorderBoxesRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'boxes' => ['required', 'array', 'min:1', 'max:500'],
            'boxes.*' => ['required', 'array:id,sort_order'],
            'boxes.*.id' => ['required', 'integer', 'min:1', 'distinct'],
            'boxes.*.sort_order' => ['required', 'integer', 'min:1', 'distinct'],
        ];
    }
}
