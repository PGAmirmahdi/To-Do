<?php

namespace App\Http\Requests\Auth;

class PushChallengeRequest extends PhoneRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'device_id' => ['required', 'uuid'],
        ];
    }
}
