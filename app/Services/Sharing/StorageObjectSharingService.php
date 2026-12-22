<?php

namespace App\Services\Sharing;

use App\Models\FileEntry;
use App\Models\ShareLink;
use App\Models\StorageProfile;
use App\Models\User;
use App\Services\Files\FileManager;
use App\Services\Storage\StorageObjectManager;
use Illuminate\Support\Facades\DB;
use Throwable;

class StorageObjectSharingService
{
    public function __construct(
        private readonly StorageObjectManager $objects,
        private readonly FileManager $files,
        private readonly ShareLinkService $shares,
    ) {}

    /**
     * @return array{share: ShareLink, token: string, copied: bool}
     */
    public function createForStorageObject(
        User $owner,
        StorageProfile $profile,
        string $path,
        ?\DateTimeInterface $expiresAt,
        bool $allowDownload,
    ): array {
        $copy = $this->objects->copyToLocalForSharing($owner, $profile, $path);

        return $this->createForCopiedFile($owner, $copy, $expiresAt, $allowDownload);
    }

    /**
     * @return array{share: ShareLink, token: string, copied: bool}
     */
    private function createForCopiedFile(
        User $owner,
        FileEntry $copy,
        ?\DateTimeInterface $expiresAt,
        bool $allowDownload,
    ): array {
        try {
            $created = DB::transaction(
                fn () => $this->shares->create($owner, $copy, $expiresAt, $allowDownload),
            );
        } catch (Throwable $exception) {
            $this->files->deleteFile($owner, $copy);

            throw $exception;
        }

        return [...$created, 'copied' => true];
    }
}
