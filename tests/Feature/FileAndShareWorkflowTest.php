<?php

namespace Tests\Feature;

use App\Models\StorageProfile;
use App\Models\User;
use App\Services\Sharing\ShareLinkService;
use App\Services\Sharing\StorageObjectSharingService;
use App\Services\Storage\StorageDiskFactory;
use App\Services\Storage\StorageObjectManager;
use App\Services\Storage\StorageProfileService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class FileAndShareWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private ?string $localRoot = null;

    protected function tearDown(): void
    {
        if ($this->localRoot !== null) {
            File::deleteDirectory($this->localRoot);
        }

        parent::tearDown();
    }

    public function test_uploads_files_into_live_profile_storage_without_catalogue_rows(): void
    {
        [$owner, $profile] = $this->createLocalProfile();
        $objects = app(StorageObjectManager::class);
        $objects->createDirectory($owner, $profile, '', 'Design exports');
        $objects->upload(
            $owner,
            $profile,
            UploadedFile::fake()->create('brand-guide.pdf', 32, 'application/pdf'),
            'Design exports',
        );

        $disk = app(StorageDiskFactory::class)->make($profile);
        $this->assertTrue($disk->exists('Design exports/brand-guide.pdf'));
        $this->assertDatabaseCount('file_entries', 0);
        $this->assertDatabaseCount('folders', 0);

        $objects->delete($owner, $profile, 'Design exports/brand-guide.pdf', 'file');

        $this->assertFalse($disk->exists('Design exports/brand-guide.pdf'));
    }

    public function test_live_folder_delete_removes_its_provider_contents(): void
    {
        [$owner, $profile] = $this->createLocalProfile();
        $objects = app(StorageObjectManager::class);
        $objects->createDirectory($owner, $profile, '', 'Remove');
        $objects->upload(
            $owner,
            $profile,
            UploadedFile::fake()->createWithContent('note.txt', 'live'),
            'Remove',
        );

        $objects->delete($owner, $profile, 'Remove', 'directory');

        $this->assertFalse(app(StorageDiskFactory::class)->make($profile)->exists('Remove/note.txt'));
        $this->assertDatabaseCount('file_entries', 0);
        $this->assertDatabaseCount('folders', 0);
    }

    public function test_share_tokens_are_hashed_and_expired_links_cannot_be_resolved(): void
    {
        [$owner, $profile] = $this->createLocalProfile();
        app(StorageDiskFactory::class)->make($profile)->put('report.pdf', 'live report');
        $created = app(StorageObjectSharingService::class)->createForStorageObject(
            $owner,
            $profile,
            'report.pdf',
            now()->addDay(),
            true,
        );

        $this->assertSame(hash('sha256', $created['token']), $created['share']->token_hash);
        $this->assertNotSame($created['token'], $created['share']->token_hash);
        $this->assertSame($created['token'], $created['share']->token_encrypted);
        $this->assertNotSame($created['token'], $created['share']->getRawOriginal('token_encrypted'));
        $this->assertSame($created['share']->id, app(ShareLinkService::class)->findActive($created['token'])->id);

        $this->actingAs($owner)
            ->get(route('shares.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('shares/index')
                ->where('profiles.0.id', $profile->id)
                ->where('shares.0.share_url', route('share.show', $created['token'])));

        $this->travel(2)->days();
        $this->get(route('share.show', $created['token']))->assertNotFound();

        $this->actingAs($owner)
            ->get(route('shares.index'))
            ->assertInertia(fn ($page) => $page
                ->where('shares.0.share_url', null));
    }

    public function test_non_owner_cannot_access_the_private_file_workspace(): void
    {
        [$owner] = $this->createLocalProfile();
        $otherUser = User::factory()->create();

        $this->actingAs($otherUser)->get(route('files.index'))->assertForbidden();

        $this->assertDatabaseHas('installation_states', ['owner_id' => $owner->id]);
    }

    /**
     * @return array{User, StorageProfile}
     */
    private function createLocalProfile(): array
    {
        $owner = User::factory()->create();
        $this->markInstalled($owner);

        $profile = app(StorageProfileService::class)->create($owner, [
            'name' => 'Test storage',
            'driver' => 'local',
        ], true);
        $this->localRoot = storage_path('app/private/'.$profile->local_root);

        return [$owner, $profile];
    }
}
