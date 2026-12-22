<?php

namespace App\Services\Storage;

use App\Models\StorageProfile;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use RuntimeException;

class StorageDiskFactory
{
    public function make(StorageProfile $profile): FilesystemAdapter
    {
        if (! $profile->is_active) {
            throw new RuntimeException('This storage profile is disabled.');
        }

        if ($profile->driver === 'local') {
            if (! $profile->local_root) {
                throw new RuntimeException('The local storage path is not configured.');
            }

            return Storage::build([
                'driver' => 'local',
                'root' => storage_path('app/private/'.$profile->local_root),
                'throw' => true,
                'visibility' => 'private',
                'directory_visibility' => 'private',
            ]);
        }

        if ($profile->driver !== 's3') {
            throw new InvalidArgumentException('Unsupported storage driver.');
        }

        if (! $profile->bucket || ! $profile->access_key || ! $profile->secret_key) {
            throw new RuntimeException('The S3-compatible storage credentials are incomplete.');
        }

        return Storage::build([
            'driver' => 's3',
            'key' => $profile->access_key,
            'secret' => $profile->secret_key,
            'region' => $profile->region ?: 'us-east-1',
            'bucket' => $profile->bucket,
            'endpoint' => $profile->endpoint ?: null,
            'use_path_style_endpoint' => $profile->path_style,
            'throw' => true,
            'visibility' => 'private',
        ]);
    }

    public function path(StorageProfile $profile, string $path): string
    {
        $prefix = trim((string) $profile->prefix, '/');
        $path = ltrim($path, '/');

        return $prefix === '' ? $path : $prefix.'/'.$path;
    }
}
