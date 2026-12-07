<?php

namespace App\Http\Requests\Auth;

class PasswordResetRequest extends PhoneRequest
{
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'reset_token' => ['required', 'regex:/^[a-f0-9]{64}$/D'],
            'password' => ['required', 'string', 'min:10', 'max:72', 'confirmed'],
        ];
    }
}
