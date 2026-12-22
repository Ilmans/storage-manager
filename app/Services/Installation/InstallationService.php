<?php

namespace App\Services\Installation;

use App\Models\InstallationState;
use App\Models\User;
use App\Services\Storage\StorageProfileService;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InstallationService
{
    public function __construct(private readonly StorageProfileService $profiles) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function install(array $data): User
    {
        return DB::transaction(function () use ($data): User {
            $state = InstallationState::query()->lockForUpdate()->findOrFail(1);

            if ($state->installed_at !== null || User::query()->exists()) {
                throw ValidationException::withMessages([
                    'installation' => 'MPVault has already been installed.',
                ]);
            }

            $owner = User::query()->create([
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'],
            ]);

            $this->profiles->create($owner, [
                'name' => $data['storage_name'],
                'driver' => $data['storage_driver'],
                'bucket' => $data['bucket'] ?? null,
                'region' => $data['region'] ?? null,
                'endpoint' => $data['endpoint'] ?? null,
                'access_key' => $data['access_key'] ?? null,
                'secret_key' => $data['secret_key'] ?? null,
                'prefix' => $data['prefix'] ?? null,
                'path_style' => $data['path_style'] ?? false,
            ], true);

            $state->update([
                'owner_id' => $owner->id,
                'installed_at' => now(),
            ]);

            return $owner;
        });
    }
}
