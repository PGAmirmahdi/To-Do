<?php

namespace App\Http\Requests\Auth;

class VerifyCodeRequest extends PhoneRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'code' => ['required', 'digits:6'],
            'remember' => ['sometimes', 'boolean'],
        ];
    }
}
