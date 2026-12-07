<?php

namespace App\Http\Requests\Auth;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:120'],
            'avatar_index' => ['sometimes', 'required', 'integer', 'between:1,'.User::AVATAR_COUNT],
        ];
    }

    public function messages(): array
    {
        return [
            'name.min' => 'نام باید دست‌کم دو نویسه داشته باشد.',
            'name.max' => 'نام حداکثر می‌تواند ۱۲۰ نویسه داشته باشد.',
            'avatar_index.between' => 'یکی از عکس‌های پروفایل موجود را انتخاب کنید.',
        ];
    }
}
