<?php

namespace App\Http\Requests\Board;

use Illuminate\Foundation\Http\FormRequest;

class ReorderCardsRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'cards' => ['required', 'array', 'min:1', 'max:1500'],
            'cards.*' => ['required', 'array:id,box_id,sort_order'],
            'cards.*.id' => ['required', 'integer', 'min:1', 'distinct'],
            'cards.*.box_id' => ['required', 'integer', 'min:1'],
            'cards.*.sort_order' => ['required', 'integer', 'min:1'],
        ];
    }
}
