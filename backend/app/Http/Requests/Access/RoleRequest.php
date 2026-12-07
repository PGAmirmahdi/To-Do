<?php

namespace App\Http\Requests\Access;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RoleRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:80', 'regex:/^[a-z][a-z0-9_-]*$/D', Rule::unique('roles')->ignore($this->route('role'))],
            'permissions' => ['present', 'array', 'max:250'],
            'permissions.*' => ['string', 'distinct', 'exists:permissions,name'],
        ];
    }
}
