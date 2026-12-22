<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StoreInstallationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $s3 = $this->input('storage_driver') === 's3';

        return [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'storage_name' => ['required', 'string', 'max:120'],
            'storage_driver' => ['required', Rule::in(['local', 's3'])],
            'bucket' => [$s3 ? 'required' : 'nullable', 'string', 'max:255'],
            'region' => ['nullable', 'string', 'max:128'],
            'endpoint' => ['nullable', 'url', 'max:2048'],
            'access_key' => [$s3 ? 'required' : 'nullable', 'string', 'max:255'],
            'secret_key' => [$s3 ? 'required' : 'nullable', 'string', 'max:4096'],
            'prefix' => ['nullable', 'string', 'max:512', 'regex:/^[a-zA-Z0-9._\/-]*$/', 'not_regex:/\.\./'],
            'path_style' => ['sometimes', 'boolean'],
        ];
    }
}
