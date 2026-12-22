<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $owner_id
 * @property string $name
 * @property string $driver
 * @property string|null $local_root
 * @property string|null $bucket
 * @property string|null $region
 * @property string|null $endpoint
 * @property string|null $access_key
 * @property string|null $secret_key
 * @property string|null $prefix
 * @property bool $path_style
 * @property bool $is_default
 * @property bool $is_active
 */
#[Hidden(['access_key', 'secret_key'])]
class StorageProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'owner_id',
        'name',
        'driver',
        'local_root',
        'bucket',
        'region',
        'endpoint',
        'access_key',
        'secret_key',
        'prefix',
        'path_style',
        'is_default',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'secret_key' => 'encrypted',
            'path_style' => 'boolean',
            'is_default' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    /** @return BelongsTo<User, $this> */
    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    /** @return HasMany<Folder, $this> */
    public function folders(): HasMany
    {
        return $this->hasMany(Folder::class);
    }

    /** @return HasMany<FileEntry, $this> */
    public function files(): HasMany
    {
        return $this->hasMany(FileEntry::class);
    }
}
