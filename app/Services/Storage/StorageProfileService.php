<?php

namespace App\Services\Storage;

use App\Models\StorageProfile;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class StorageProfileService
{
    public function __construct(private readonly StorageDiskFactory $diskFactory) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(User $owner, array $data, bool $makeDefault = false): StorageProfile
    {
        if (! in_array($data['driver'] ?? null, ['local', 's3'], true)) {
            throw ValidationException::withMessages(['driver' => 'Choose a supported storage type.']);
        }

        return DB::transaction(function () use ($owner, $data, $makeDefault): StorageProfile {
            if ($makeDefault) {
                $owner->storageProfiles()->update(['is_default' => false]);
            }

            $localRoot = $data['driver'] === 'local'
                ? 'mpvault/'.$owner->id.'/'.Str::uuid()
                : null;

            $profile = $owner->storageProfiles()->create([
                'name' => $data['name'],
                'driver' => $data['driver'],
                'local_root' => $localRoot,
                'bucket' => $data['bucket'] ?? null,
                'region' => $data['region'] ?? null,
                'endpoint' => $data['endpoint'] ?? null,
                'access_key' => $data['access_key'] ?? null,
                'secret_key' => $data['secret_key'] ?? null,
                'prefix' => $data['prefix'] ?? null,
                'path_style' => (bool) ($data['path_style'] ?? false),
                'is_default' => $makeDefault,
                'is_active' => true,
            ]);

            if ($localRoot) {
                File::ensureDirectoryExists(storage_path('app/private/'.$localRoot), 0700, true);
            }

            return $profile;
        });
    }

    public function setDefault(User $owner, StorageProfile $profile): void
    {
        abort_unless($profile->owner_id === $owner->id, 404);

        DB::transaction(function () use ($owner, $profile): void {
            $owner->storageProfiles()->update(['is_default' => false]);
            $profile->update(['is_default' => true]);
        });
    }

    public function testConnection(User $owner, StorageProfile $profile): void
    {
        abort_unless($profile->owner_id === $owner->id, 404);

        $path = $this->diskFactory->path($profile, '.mpvault-check-'.Str::uuid());
        $disk = $this->diskFactory->make($profile);

        if (! $disk->put($path, 'MPVault storage connection check')) {
            throw new RuntimeException('The storage provider did not accept a test object.');
        }

        if (! $disk->delete($path)) {
            throw new RuntimeException('The test object was created but could not be removed.');
        }
    }

    public function delete(User $owner, StorageProfile $profile): void
    {
        abort_unless($profile->owner_id === $owner->id, 404);

        if ($profile->files()->whereHas('shareLinks')->exists()) {
            throw ValidationException::withMessages([
                'profile' => 'Remove this profile’s share copies before disconnecting it.',
            ]);
        }

        if ($owner->storageProfiles()->count() === 1) {
            throw ValidationException::withMessages([
                'profile' => 'Keep at least one storage profile connected to MPVault.',
            ]);
        }

        if ($profile->is_default) {
            throw ValidationException::withMessages([
                'profile' => 'Choose another default storage profile before deleting this one.',
            ]);
        }

        $profile->delete();
    }
}
