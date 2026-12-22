<?php

namespace App\Services\Storage;

use App\Models\FileEntry;
use App\Models\StorageProfile;
use App\Models\User;
use App\Services\Files\FileManager;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use League\Flysystem\DirectoryAttributes;
use League\Flysystem\FileAttributes;
use RuntimeException;
use Symfony\Component\Mime\MimeTypes;
use Throwable;

class StorageObjectManager
{
    public function __construct(
        private readonly StorageDiskFactory $diskFactory,
        private readonly FileManager $files,
    ) {}

    /**
     * @return list<array{name: string, path: string, type: 'file'|'directory', mime_type: string|null, size: int, updated_at: string|null, is_managed: bool}>
     */
    public function list(User $owner, StorageProfile $profile, string $path = ''): array
    {
        $this->assertProfileOwner($owner, $profile);
        $path = $this->normalizePath($path);

        $disk = $this->diskFactory->make($profile);
        $directory = $this->diskFactory->path($profile, $path);
        if ($directory !== '') {
            $directory = rtrim($directory, '/').'/';
        }

        if ($path !== '' && ! $disk->directoryExists($directory)) {
            abort(404);
        }

        $attributes = [];
        foreach ($disk->listContents($directory, false) as $item) {
            $storedPath = $item instanceof DirectoryAttributes
                ? rtrim($item->path(), '/')
                : $item->path();
            $itemPath = $this->profileRelativePath($profile, $storedPath);

            if ($itemPath === '') {
                continue;
            }

            if (! $item instanceof DirectoryAttributes && ! $item instanceof FileAttributes) {
                continue;
            }

            $isDirectory = $item instanceof DirectoryAttributes;
            $name = Str::afterLast($itemPath, '/');

            if ($name === '' || $name === '.' || $name === '..') {
                continue;
            }

            $attributes[] = [
                'stored_path' => $item->path(),
                'name' => $name,
                'path' => $itemPath,
                'type' => $isDirectory ? 'directory' : 'file',
                'mime_type' => $isDirectory ? null : $this->mimeTypeFor($name),
                'size' => $item instanceof FileAttributes ? (int) ($item->fileSize() ?? 0) : 0,
                'updated_at' => $item->lastModified()
                    ? Carbon::createFromTimestamp($item->lastModified())->toISOString()
                    : null,
                'is_managed' => false,
            ];
        }

        $filePaths = collect($attributes)
            ->where('type', 'file')
            ->pluck('stored_path');

        if ($filePaths->isNotEmpty()) {
            $shareCopyPaths = $owner->fileEntries()
                ->where('storage_profile_id', $profile->id)
                ->whereHas('shareLinks')
                ->whereIn('stored_path', $filePaths)
                ->pluck('stored_path')
                ->flip();

            foreach ($attributes as &$item) {
                $item['is_managed'] = $shareCopyPaths->has($item['stored_path']);
            }
            unset($item);
        }

        foreach ($attributes as &$item) {
            unset($item['stored_path']);
        }
        unset($item);

        usort($attributes, static function (array $left, array $right): int {
            if ($left['type'] !== $right['type']) {
                return $left['type'] === 'directory' ? -1 : 1;
            }

            return strnatcasecmp($left['name'], $right['name']);
        });

        return $attributes;
    }

    public function normalizePath(string $path): string
    {
        if ($path === '') {
            return '';
        }

        if (str_starts_with($path, '/') || str_contains($path, '\\') || str_contains($path, "\0")) {
            throw ValidationException::withMessages(['path' => 'The storage path is invalid.']);
        }

        $segments = explode('/', $path);
        foreach ($segments as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                throw ValidationException::withMessages(['path' => 'The storage path is invalid.']);
            }
        }

        return implode('/', $segments);
    }

    public function relativePathForStoredPath(StorageProfile $profile, string $storedPath): string
    {
        $prefix = trim((string) $profile->prefix, '/');

        if ($prefix === '') {
            return $this->normalizePath($storedPath);
        }

        if (! str_starts_with($storedPath, $prefix.'/')) {
            abort(404);
        }

        return $this->normalizePath(substr($storedPath, strlen($prefix) + 1));
    }

    public function rename(
        User $owner,
        StorageProfile $profile,
        string $path,
        string $name,
        string $type,
    ): void {
        $this->assertProfileOwner($owner, $profile);
        $path = $this->normalizePath($path);
        $this->assertSafeName($name);

        if ($path === '') {
            abort(404);
        }

        $name = trim($name);
        $parent = dirname($path);
        $newPath = ($parent === '.' ? '' : $parent.'/').$name;
        $disk = $this->diskFactory->make($profile);
        $source = $this->diskFactory->path($profile, $path);
        $target = $this->diskFactory->path($profile, $newPath);

        if ($source === $target) {
            return;
        }

        if ($disk->exists($target) || $disk->directoryExists($target)) {
            throw ValidationException::withMessages(['name' => 'An item with this name already exists here.']);
        }

        if ($type === 'file') {
            if (! $disk->fileExists($source)) {
                abort(404);
            }

            $file = $owner->fileEntries()
                ->where('storage_profile_id', $profile->id)
                ->whereHas('shareLinks')
                ->where('stored_path', $source)
                ->first();

            if ($file !== null && $owner->fileEntries()
                ->whereHas('shareLinks')
                ->where('stored_path', $target)
                ->exists()) {
                throw ValidationException::withMessages(['name' => 'An item with this name already exists here.']);
            }

            if (! $disk->move($source, $target)) {
                throw new RuntimeException('The storage provider could not rename this file.');
            }

            try {
                $file?->update([
                    'stored_path' => $target,
                    'name' => $name,
                ]);
            } catch (Throwable $exception) {
                if (! $disk->move($target, $source)) {
                    throw new RuntimeException(
                        'The file was renamed in storage, but its catalogue update and rollback both failed.',
                        previous: $exception,
                    );
                }

                throw $exception;
            }

            return;
        }

        if ($type !== 'directory' || ! $disk->directoryExists($source)) {
            abort(404);
        }

        $this->renameDirectory($owner, $profile, $disk, $source, $target);
    }

    public function createDirectory(
        User $owner,
        StorageProfile $profile,
        string $path,
        string $name,
    ): void {
        $this->assertProfileOwner($owner, $profile);
        $path = $this->normalizePath($path);
        $this->assertSafeName($name);
        $name = trim($name);

        $disk = $this->diskFactory->make($profile);
        $parent = $this->diskFactory->path($profile, $path);
        if ($path !== '' && ! $disk->directoryExists($parent)) {
            abort(404);
        }

        $newPath = $path === '' ? $name : $path.'/'.$name;
        $target = $this->diskFactory->path($profile, $newPath);
        if ($disk->fileExists($target) || $disk->directoryExists($target)) {
            throw ValidationException::withMessages([
                'name' => 'An item with this name already exists here.',
            ]);
        }

        if (! $disk->makeDirectory($target)) {
            throw new RuntimeException('The storage provider could not create this folder.');
        }
    }

    public function upload(
        User $owner,
        StorageProfile $profile,
        UploadedFile $file,
        string $path = '',
    ): void {
        $this->assertProfileOwner($owner, $profile);
        $path = $this->normalizePath($path);

        $disk = $this->diskFactory->make($profile);
        $directory = $this->diskFactory->path($profile, $path);
        if ($path !== '' && ! $disk->directoryExists($directory)) {
            abort(404);
        }

        $name = basename(str_replace('\\', '/', $file->getClientOriginalName()));
        $this->assertSafeName($name);
        $relativePath = $path === '' ? $name : $path.'/'.$name;
        $storedPath = $this->diskFactory->path($profile, $relativePath);

        if ($disk->fileExists($storedPath) || $disk->directoryExists($storedPath)) {
            throw ValidationException::withMessages([
                'file' => 'An item with this name already exists here.',
            ]);
        }

        $storageDirectory = $this->diskFactory->path($profile, $path);
        if (! $disk->putFileAs($storageDirectory, $file, $name)) {
            throw new RuntimeException('The storage provider could not save this file.');
        }
    }

    public function delete(User $owner, StorageProfile $profile, string $path, string $type): void
    {
        $this->assertProfileOwner($owner, $profile);
        $path = $this->normalizePath($path);

        if ($path === '') {
            abort(404);
        }

        $disk = $this->diskFactory->make($profile);
        $storedPath = $this->diskFactory->path($profile, $path);

        if ($type === 'file') {
            $file = $owner->fileEntries()
                ->where('storage_profile_id', $profile->id)
                ->whereHas('shareLinks')
                ->where('stored_path', $storedPath)
                ->first();

            if ($file !== null) {
                if (! $disk->fileExists($storedPath)) {
                    abort(404);
                }

                $this->files->deleteFile($owner, $file);

                return;
            }

            if (! $disk->fileExists($storedPath)) {
                abort(404);
            }

            if (! $disk->delete($storedPath)) {
                throw new RuntimeException('The storage provider could not delete this file.');
            }

            return;
        }

        if ($type !== 'directory' || ! $disk->directoryExists($storedPath)) {
            abort(404);
        }

        if ($this->managedFilesUnder($owner, $profile, $storedPath)->exists()) {
            throw ValidationException::withMessages([
                'path' => 'This folder contains shared copies. Remove those files before deleting the folder.',
            ]);
        }

        if (! $disk->deleteDirectory($storedPath)) {
            throw new RuntimeException('The storage provider could not delete this folder.');
        }
    }

    /**
     * @return resource
     */
    public function openReadStream(User $owner, StorageProfile $profile, string $path)
    {
        $this->assertProfileOwner($owner, $profile);
        $path = $this->normalizePath($path);

        if ($path === '') {
            abort(404);
        }

        $disk = $this->diskFactory->make($profile);
        $storedPath = $this->diskFactory->path($profile, $path);

        if (! $disk->fileExists($storedPath)) {
            abort(404);
        }

        $stream = $disk->readStream($storedPath);
        if (! is_resource($stream)) {
            throw new RuntimeException('The file could not be read from its storage provider.');
        }

        return $stream;
    }

    public function copyToLocalForSharing(
        User $owner,
        StorageProfile $sourceProfile,
        string $sourcePath,
    ): FileEntry {
        $this->assertProfileOwner($owner, $sourceProfile);
        $sourcePath = $this->normalizePath($sourcePath);

        if ($sourcePath === '') {
            abort(404);
        }

        $sourceDisk = $this->diskFactory->make($sourceProfile);
        $sourceStoredPath = $this->diskFactory->path($sourceProfile, $sourcePath);
        if (! $sourceDisk->fileExists($sourceStoredPath)) {
            abort(404);
        }

        $name = Str::afterLast($sourcePath, '/');
        $this->assertSafeName($name);
        $mimeType = $this->mimeTypeFor($name);
        $size = $sourceDisk->size($sourceStoredPath);

        $localProfile = $owner->storageProfiles()
            ->where('driver', 'local')
            ->where('is_active', true)
            ->orderByDesc('is_default')
            ->orderBy('id')
            ->first();

        if ($localProfile === null) {
            throw ValidationException::withMessages([
                'profile' => 'Connect an active local storage profile before sharing storage objects.',
            ]);
        }

        $extension = pathinfo($name, PATHINFO_EXTENSION);
        $extension = preg_match('/^[a-zA-Z0-9]{1,16}$/', $extension) ? '.'.$extension : '';
        $localStoredPath = $this->diskFactory->path($localProfile, (string) Str::uuid().$extension);
        $localDisk = $this->diskFactory->make($localProfile);
        $stream = $sourceDisk->readStream($sourceStoredPath);

        if (! is_resource($stream)) {
            throw new RuntimeException('The file could not be read from its storage provider.');
        }

        try {
            if (! $localDisk->writeStream($localStoredPath, $stream)) {
                throw new RuntimeException('The local storage provider could not save a share copy.');
            }
        } finally {
            fclose($stream);
        }

        try {
            return $owner->fileEntries()->create([
                'storage_profile_id' => $localProfile->id,
                'name' => trim($name),
                'stored_path' => $localStoredPath,
                'mime_type' => $mimeType ?: 'application/octet-stream',
                'size' => $size,
            ]);
        } catch (Throwable $exception) {
            if (! $localDisk->delete($localStoredPath)) {
                throw new RuntimeException(
                    'The share copy could not be registered or cleaned up in local storage.',
                    previous: $exception,
                );
            }

            throw $exception;
        }
    }

    private function renameDirectory(
        User $owner,
        StorageProfile $profile,
        FilesystemAdapter $disk,
        string $source,
        string $target,
    ): void {
        $managedFiles = $this->managedFilesUnder($owner, $profile, $source)->get();
        $attributes = $disk->listContents($source, true);
        $metadataUpdated = false;

        try {
            if (! $disk->makeDirectory($target)) {
                throw new RuntimeException('The storage provider could not create the destination folder.');
            }

            foreach ($attributes as $item) {
                $itemPath = $item->path();
                if (! str_starts_with($itemPath, $source.'/')) {
                    continue;
                }

                $destination = $target.'/'.substr($itemPath, strlen($source) + 1);
                if ($item instanceof DirectoryAttributes) {
                    if (! $disk->makeDirectory($destination)) {
                        throw new RuntimeException('The storage provider could not create a destination folder.');
                    }

                    continue;
                }

                if ($disk->exists($destination) || ! $disk->copy($itemPath, $destination)) {
                    throw new RuntimeException('The storage provider could not copy a file while renaming this folder.');
                }
            }

            DB::transaction(function () use ($managedFiles, $source, $target): void {
                foreach ($managedFiles as $file) {
                    $file->update([
                        'stored_path' => $target.'/'.substr($file->stored_path, strlen($source) + 1),
                    ]);
                }
            });
            $metadataUpdated = true;

            if (! $disk->deleteDirectory($source)) {
                throw new RuntimeException('The folder was renamed, but the old storage path could not be removed.');
            }
        } catch (Throwable $exception) {
            if (! $metadataUpdated && ! $disk->deleteDirectory($target)) {
                throw new RuntimeException(
                    'The folder rename failed and its partial destination could not be removed.',
                    previous: $exception,
                );
            }

            throw $exception;
        }
    }

    /** @return HasMany<FileEntry, User> */
    private function managedFilesUnder(User $owner, StorageProfile $profile, string $path): HasMany
    {
        return $owner->fileEntries()
            ->where('storage_profile_id', $profile->id)
            ->whereHas('shareLinks')
            ->whereRaw('SUBSTR(stored_path, 1, ?) = ?', [strlen($path) + 1, $path.'/']);
    }

    private function profileRelativePath(StorageProfile $profile, string $path): string
    {
        $prefix = trim((string) $profile->prefix, '/');

        if ($prefix !== '' && $path === $prefix) {
            return '';
        }

        return $this->relativePathForStoredPath($profile, $path);
    }

    private function mimeTypeFor(string $name): string
    {
        $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));

        return MimeTypes::getDefault()->getMimeTypes($extension)[0] ?? 'application/octet-stream';
    }

    private function assertProfileOwner(User $owner, StorageProfile $profile): void
    {
        abort_unless($profile->owner_id === $owner->id, 404);
    }

    private function assertSafeName(string $name): void
    {
        $name = trim($name);

        if ($name === '' || $name === '.' || $name === '..' || preg_match('/[\/\\\\\x00]/', $name)) {
            throw ValidationException::withMessages(['name' => 'Enter a valid name without path separators.']);
        }
    }
}
