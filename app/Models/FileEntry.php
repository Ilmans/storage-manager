<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $owner_id
 * @property int $storage_profile_id
 * @property int|null $folder_id
 * @property string $name
 * @property string $stored_path
 * @property string $mime_type
 * @property int $size
 */
class FileEntry extends Model
{
    use HasFactory;

    protected $fillable = [
        'owner_id',
        'storage_profile_id',
        'folder_id',
        'name',
        'stored_path',
        'mime_type',
        'size',
    ];

    /** @return BelongsTo<User, $this> */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /** @return BelongsTo<StorageProfile, $this> */
    public function storageProfile(): BelongsTo
    {
        return $this->belongsTo(StorageProfile::class);
    }

    /** @return BelongsTo<Folder, $this> */
    public function folder(): BelongsTo
    {
        return $this->belongsTo(Folder::class);
    }

    /** @return HasMany<ShareLink, $this> */
    public function shareLinks(): HasMany
    {
        return $this->hasMany(ShareLink::class);
    }
}
