<?php

namespace App\Services\Files;

use App\Models\FileEntry;
use App\Models\User;
use App\Services\Storage\StorageDiskFactory;
use RuntimeException;

class FileManager
{
    public function __construct(private readonly StorageDiskFactory $diskFactory) {}

    public function deleteFile(User $owner, FileEntry $file): void
    {
        abort_unless($file->owner_id === $owner->id, 404);
        $profile = $owner->storageProfiles()->findOrFail($file->storage_profile_id);

        if (! $this->diskFactory->make($profile)->delete($file->stored_path)) {
            throw new RuntimeException('The file could not be removed from its storage provider.');
        }

        $file->delete();
    }

    /**
     * @return resource
     */
    public function openReadStream(FileEntry $file)
    {
        $profile = $file->storageProfile;
        $stream = $this->diskFactory->make($profile)->readStream($file->stored_path);

        if (! is_resource($stream)) {
            throw new RuntimeException('The file could not be read from its storage provider.');
        }

        return $stream;
    }
}
