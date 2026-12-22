<?php

namespace Tests\Feature;

use App\Models\ShareLink;
use App\Models\StorageProfile;
use App\Models\User;
use App\Services\Sharing\ShareLinkService;
use App\Services\Storage\StorageDiskFactory;
use App\Services\Storage\StorageProfileService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class StorageObjectWorkflowTest extends TestCase
{
    use RefreshDatabase;

    /** @var list<string> */
    private array $localRoots = [];

    protected function tearDown(): void
    {
        foreach ($this->localRoots as $localRoot) {
            File::deleteDirectory($localRoot);
        }

        parent::tearDown();
    }

    public function test_live_browser_lists_real_storage_objects_and_nested_contents(): void
    {
        [$owner, $profile] = $this->createLocalProfile(prefix: 'archive');
        $disk = app(StorageDiskFactory::class)->make($profile);
        $disk->put('archive/reports/annual.pdf', 'report bytes');
        $owner->fileEntries()->create([
            'storage_profile_id' => $profile->id,
            'name' => 'stale-catalog-name.pdf',
            'stored_path' => 'archive/reports/annual.pdf',
            'mime_type' => 'application/pdf',
            'size' => 999,
        ]);

        $this->actingAs($owner)
            ->get(route('files.index', ['profile' => $profile->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('files/index')
                ->where('profile.name', $profile->name)
                ->where('entries.0.name', 'reports')
                ->where('entries.0.type', 'directory'));

        $this->actingAs($owner)
            ->get(route('files.index', ['profile' => $profile->id, 'path' => 'reports']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('files/index')
                ->where('entries.0.name', 'annual.pdf')
                ->where('entries.0.path', 'reports/annual.pdf')
                ->where('entries.0.size', 12)
                ->where('entries.0.is_managed', false));
    }

    public function test_creating_folders_and_uploading_files_only_changes_live_storage(): void
    {
        [$owner, $profile] = $this->createLocalProfile(prefix: 'archive');
        $disk = app(StorageDiskFactory::class)->make($profile);

        $this->actingAs($owner)
            ->post(route('storage.folders.store', $profile), [
                'path' => '',
                'name' => 'projects',
            ])
            ->assertSessionHas('status', 'Folder created in storage.');

        $this->assertTrue($disk->directoryExists('archive/projects'));

        $this->actingAs($owner)
            ->post(route('storage.folders.store', $profile), [
                'path' => 'projects',
                'name' => 'reports',
            ])
            ->assertSessionHas('status', 'Folder created in storage.');

        $this->actingAs($owner)
            ->post(route('storage.objects.upload', $profile), [
                'path' => 'projects/reports',
                'file' => UploadedFile::fake()->createWithContent('annual.txt', 'live bytes'),
            ])
            ->assertSessionHas('status', 'File uploaded to storage.');

        $this->assertSame('live bytes', $disk->get('archive/projects/reports/annual.txt'));
        $this->assertDatabaseCount('file_entries', 0);
        $this->assertDatabaseCount('folders', 0);
    }

    public function test_live_file_rename_and_delete_update_the_real_object_and_managed_record(): void
    {
        [$owner, $profile] = $this->createLocalProfile(prefix: 'objects');
        $disk = app(StorageDiskFactory::class)->make($profile);
        $disk->put('objects/old-name.txt', 'content');
        $file = $owner->fileEntries()->create([
            'storage_profile_id' => $profile->id,
            'name' => 'Old display name.txt',
            'stored_path' => 'objects/old-name.txt',
            'mime_type' => 'text/plain',
            'size' => 7,
        ]);
        app(ShareLinkService::class)->create($owner, $file, null, true);

        $this->actingAs($owner)
            ->patch(route('storage.objects.rename', $profile), [
                'path' => 'old-name.txt',
                'name' => 'new-name.txt',
                'type' => 'file',
            ])
            ->assertSessionHas('status', 'Storage item renamed.');

        $this->assertFalse($disk->exists('objects/old-name.txt'));
        $this->assertTrue($disk->exists('objects/new-name.txt'));
        $this->assertSame('objects/new-name.txt', $file->fresh()->stored_path);
        $this->assertSame('new-name.txt', $file->fresh()->name);

        $this->actingAs($owner)
            ->delete(route('storage.objects.destroy', $profile), [
                'path' => 'new-name.txt',
                'type' => 'file',
            ])
            ->assertSessionHas('status', 'Storage item deleted.');

        $this->assertFalse($disk->exists('objects/new-name.txt'));
        $this->assertDatabaseMissing('file_entries', ['id' => $file->id]);
    }

    public function test_live_directory_rename_and_delete_operate_on_nested_objects(): void
    {
        [$owner, $profile] = $this->createLocalProfile(prefix: 'objects');
        $disk = app(StorageDiskFactory::class)->make($profile);
        $disk->put('objects/source/nested/readme.txt', 'content');

        $this->actingAs($owner)
            ->patch(route('storage.objects.rename', $profile), [
                'path' => 'source',
                'name' => 'renamed',
                'type' => 'directory',
            ])
            ->assertSessionHas('status', 'Storage item renamed.');

        $this->assertFalse($disk->exists('objects/source/nested/readme.txt'));
        $this->assertTrue($disk->exists('objects/renamed/nested/readme.txt'));

        $this->actingAs($owner)
            ->delete(route('storage.objects.destroy', $profile), [
                'path' => 'renamed',
                'type' => 'directory',
            ])
            ->assertSessionHas('status', 'Storage item deleted.');

        $this->assertFalse($disk->exists('objects/renamed/nested/readme.txt'));
    }

    public function test_live_directory_rename_updates_managed_file_paths(): void
    {
        [$owner, $profile] = $this->createLocalProfile(prefix: 'objects');
        $disk = app(StorageDiskFactory::class)->make($profile);
        $disk->put('objects/source/managed.txt', 'content');
        $file = $owner->fileEntries()->create([
            'storage_profile_id' => $profile->id,
            'name' => 'Managed display name.txt',
            'stored_path' => 'objects/source/managed.txt',
            'mime_type' => 'text/plain',
            'size' => 7,
        ]);
        app(ShareLinkService::class)->create($owner, $file, null, true);

        $this->actingAs($owner)
            ->patch(route('storage.objects.rename', $profile), [
                'path' => 'source',
                'name' => 'renamed',
                'type' => 'directory',
            ])
            ->assertSessionHas('status', 'Storage item renamed.');

        $this->assertSame('objects/renamed/managed.txt', $file->fresh()->stored_path);
        $this->assertSame('Managed display name.txt', $file->fresh()->name);
    }

    public function test_folder_with_managed_files_cannot_be_deleted_from_live_storage_view(): void
    {
        [$owner, $profile] = $this->createLocalProfile(prefix: 'objects');
        $disk = app(StorageDiskFactory::class)->make($profile);
        $disk->put('objects/source/managed.txt', 'content');
        $file = $owner->fileEntries()->create([
            'storage_profile_id' => $profile->id,
            'name' => 'Managed display name.txt',
            'stored_path' => 'objects/source/managed.txt',
            'mime_type' => 'text/plain',
            'size' => 7,
        ]);
        app(ShareLinkService::class)->create($owner, $file, null, true);

        $this->actingAs($owner)
            ->delete(route('storage.objects.destroy', $profile), [
                'path' => 'source',
                'type' => 'directory',
            ])
            ->assertSessionHasErrors('path');

        $this->assertTrue($disk->exists('objects/source/managed.txt'));
    }

    public function test_sharing_a_live_object_copies_it_to_local_storage_first(): void
    {
        [$owner, $localProfile] = $this->createLocalProfile('Private local');
        [, $sourceProfile] = $this->createLocalProfile(
            name: 'External source',
            prefix: 'external',
            isDefault: false,
            owner: $owner,
        );
        $disk = app(StorageDiskFactory::class)->make($sourceProfile);
        $disk->put('external/report.pdf', 'private report');

        $this->actingAs($owner)
            ->post(route('storage.objects.share', $sourceProfile), [
                'path' => 'report.pdf',
                'allow_download' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('status', 'A private local copy was created for this share.')
            ->assertSessionHas('share_url');

        $share = ShareLink::query()->with('file.storageProfile')->firstOrFail();
        $this->assertSame('local', $share->file->storageProfile->driver);
        $this->assertSame($localProfile->id, $share->file->storage_profile_id);
        $this->assertNotSame('external/report.pdf', $share->file->stored_path);
        $this->assertSame('private report', app(StorageDiskFactory::class)
            ->make($localProfile)
            ->get($share->file->stored_path));

        $url = session('share_url');
        $token = basename(parse_url($url, PHP_URL_PATH));
        $this->assertSame($share->id, app(ShareLinkService::class)->findActive($token)->id);
    }

    public function test_sharing_a_live_object_parses_its_expiration_date(): void
    {
        [$owner, $profile] = $this->createLocalProfile();
        app(StorageDiskFactory::class)->make($profile)->put('expires.pdf', 'private report');
        $expiresAt = now()->addDays(7)->toIso8601String();

        $this->actingAs($owner)
            ->post(route('storage.objects.share', $profile), [
                'path' => 'expires.pdf',
                'expires_at' => $expiresAt,
                'allow_download' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('share_url');

        $share = ShareLink::query()->firstOrFail();
        $this->assertSame(
            Carbon::parse($expiresAt)->toDateTimeString(),
            $share->expires_at?->toDateTimeString(),
        );
    }

    public function test_sharing_a_live_s3_object_copies_it_to_local_storage(): void
    {
        [$owner, $localProfile] = $this->createLocalProfile();
        $s3Profile = $owner->storageProfiles()->create([
            'name' => 'Remote archive',
            'driver' => 's3',
            'bucket' => 'remote-archive',
            'region' => 'us-east-1',
            'access_key' => 'access-key',
            'secret_key' => 'secret-key',
            'prefix' => 'prefix',
            'is_active' => true,
        ]);
        $sourceRoot = storage_path('app/testing/'.uniqid('s3-source-', true));
        File::ensureDirectoryExists($sourceRoot);
        $this->localRoots[] = $sourceRoot;
        $sourceDisk = Storage::build([
            'driver' => 'local',
            'root' => $sourceRoot,
            'throw' => true,
        ]);
        $sourceDisk->put('prefix/remote.pdf', 'remote bytes');

        $realFactory = new StorageDiskFactory;
        $factory = \Mockery::mock(StorageDiskFactory::class)->makePartial();
        $factory->shouldReceive('make')->andReturnUsing(
            fn (StorageProfile $profile) => $profile->driver === 's3'
                ? $sourceDisk
                : $realFactory->make($profile),
        );
        $factory->shouldReceive('path')->andReturnUsing(
            fn (StorageProfile $profile, string $path) => $realFactory->path($profile, $path),
        );
        $this->app->instance(StorageDiskFactory::class, $factory);

        $this->actingAs($owner)
            ->post(route('storage.objects.share', $s3Profile), [
                'path' => 'remote.pdf',
                'allow_download' => true,
            ])
            ->assertRedirect()
            ->assertSessionHas('status', 'A private local copy was created for this share.')
            ->assertSessionHas('share_url');

        $share = ShareLink::query()->with('file.storageProfile')->firstOrFail();
        $this->assertSame('local', $share->file->storageProfile->driver);
        $this->assertSame($localProfile->id, $share->file->storage_profile_id);
        $this->assertSame('remote bytes', app(StorageDiskFactory::class)
            ->make($localProfile)
            ->get($share->file->stored_path));
        $this->assertDatabaseCount('file_entries', 1);
    }

    public function test_share_service_rejects_non_local_files(): void
    {
        [$owner] = $this->createLocalProfile();
        $s3Profile = $owner->storageProfiles()->create([
            'name' => 'Remote archive',
            'driver' => 's3',
            'bucket' => 'remote-archive',
            'region' => 'us-east-1',
            'access_key' => 'access-key',
            'secret_key' => 'secret-key',
            'is_active' => true,
        ]);
        $file = $owner->fileEntries()->create([
            'storage_profile_id' => $s3Profile->id,
            'name' => 'remote.pdf',
            'stored_path' => 'remote.pdf',
            'mime_type' => 'application/pdf',
            'size' => 12,
        ]);

        $this->expectException(ValidationException::class);
        app(ShareLinkService::class)->create($owner, $file, now()->addDay(), true);
    }

    private function createLocalProfile(
        string $name = 'Local test storage',
        string $prefix = '',
        bool $isDefault = true,
        ?User $owner = null,
    ): array {
        $owner ??= User::factory()->create();
        $this->markInstalled($owner);

        $profile = app(StorageProfileService::class)->create($owner, [
            'name' => $name,
            'driver' => 'local',
            'prefix' => $prefix,
        ], $isDefault);
        $this->localRoots[] = storage_path('app/private/'.$profile->local_root);

        return [$owner, $profile];
    }
}
