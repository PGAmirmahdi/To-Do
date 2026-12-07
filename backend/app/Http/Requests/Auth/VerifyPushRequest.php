<?php

namespace App\Http\Requests\Auth;

class VerifyPushRequest extends VerifyCodeRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'device_id' => ['required', 'uuid'],
        ];
    }
}
