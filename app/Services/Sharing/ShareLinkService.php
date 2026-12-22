<?php

namespace App\Services\Sharing;

use App\Models\FileEntry;
use App\Models\ShareLink;
use App\Models\User;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ShareLinkService
{
    /**
     * @return array{share: ShareLink, token: string}
     */
    public function create(
        User $owner,
        FileEntry $file,
        ?\DateTimeInterface $expiresAt,
        bool $allowDownload,
    ): array {
        abort_unless($file->owner_id === $owner->id, 404);
        $file->loadMissing('storageProfile');

        if ($file->storageProfile->driver !== 'local') {
            throw ValidationException::withMessages([
                'file_entry_id' => 'Share links are available only for files stored locally.',
            ]);
        }

        $token = Str::random(64);
        $share = $owner->shareLinks()->create([
            'file_entry_id' => $file->id,
            'token_hash' => hash('sha256', $token),
            'token_encrypted' => $token,
            'expires_at' => $expiresAt,
            'allow_download' => $allowDownload,
        ]);

        return ['share' => $share, 'token' => $token];
    }

    public function findActive(string $token): ShareLink
    {
        return ShareLink::query()
            ->with(['file.storageProfile'])
            ->where('token_hash', hash('sha256', $token))
            ->whereNull('revoked_at')
            ->where(fn ($query) => $query->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->firstOrFail();
    }

    public function revoke(User $owner, ShareLink $share): void
    {
        abort_unless($share->owner_id === $owner->id, 404);
        $share->update(['revoked_at' => now()]);
    }
}
