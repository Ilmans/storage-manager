<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $owner_id
 * @property string $token_hash
 * @property string|null $token_encrypted
 * @property Carbon|null $expires_at
 * @property Carbon|null $revoked_at
 * @property bool $allow_download
 */
class ShareLink extends Model
{
    use HasFactory;

    protected $fillable = [
        'owner_id',
        'file_entry_id',
        'token_hash',
        'token_encrypted',
        'expires_at',
        'revoked_at',
        'allow_download',
    ];

    protected function casts(): array
    {
        return [
            'token_encrypted' => 'encrypted',
            'expires_at' => 'datetime',
            'revoked_at' => 'datetime',
            'allow_download' => 'boolean',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /** @return BelongsTo<FileEntry, $this> */
    public function file(): BelongsTo
    {
        return $this->belongsTo(FileEntry::class, 'file_entry_id');
    }
}
