<?php

namespace App\Http\Requests\Access;

use App\Services\AuthService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UserRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('phone'))) {
            $this->merge(['phone' => AuthService::normalizePhone($this->input('phone'))]);
        }
        if (is_string($this->input('email'))) {
            $this->merge(['email' => mb_strtolower(trim($this->input('email')))]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'required_without:phone', 'email', 'max:255', Rule::unique('users')->ignore($this->route('user'))],
            'phone' => ['nullable', 'required_without:email', 'regex:/^09[0-9]{9}$/D', Rule::unique('users')->ignore($this->route('user'))],
            'password' => ['nullable', 'string', 'min:10', 'max:72'],
            'active' => ['required', 'boolean'],
            'roles' => ['required', 'array', 'min:1', 'max:30'],
            'roles.*' => ['required', 'string', 'distinct', 'exists:roles,name'],
        ];
    }
}
