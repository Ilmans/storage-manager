<?php

namespace Tests\Feature;

use App\Models\InstallationState;
use App\Models\StorageProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class InstallationTest extends TestCase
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

    public function test_first_run_installer_creates_the_single_owner_and_private_local_storage(): void
    {
        $this->get('/')
            ->assertRedirect(route('setup.create'));

        $this->get(route('setup.create'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('setup'));

        $this->post(route('setup.store'), [
            'name' => 'Vault Owner',
            'email' => 'owner@example.com',
            'password' => 'StrongPass!123',
            'password_confirmation' => 'StrongPass!123',
            'storage_name' => 'Private files',
            'storage_driver' => 'local',
        ])->assertRedirect(route('files.index'));

        $owner = User::query()->sole();
        $profile = StorageProfile::query()->sole();
        $this->localRoot = storage_path('app/private/'.$profile->local_root);

        $this->assertAuthenticatedAs($owner);
        $this->assertSame($owner->id, InstallationState::query()->findOrFail(1)->owner_id);
        $this->assertSame('local', $profile->driver);
        $this->assertTrue($profile->is_default);
        $this->assertStringStartsWith('mpvault/'.$owner->id.'/', $profile->local_root);
    }

    public function test_installer_cannot_create_a_second_owner_and_public_registration_is_disabled(): void
    {
        $this->post(route('setup.store'), [
            'name' => 'First owner',
            'email' => 'owner@example.com',
            'password' => 'StrongPass!123',
            'password_confirmation' => 'StrongPass!123',
            'storage_name' => 'Local files',
            'storage_driver' => 'local',
        ])->assertRedirect(route('files.index'));

        $this->post(route('setup.store'), [
            'name' => 'Second owner',
            'email' => 'second@example.com',
            'password' => 'StrongPass!123',
            'password_confirmation' => 'StrongPass!123',
            'storage_name' => 'Another profile',
            'storage_driver' => 'local',
        ])->assertSessionHasErrors('installation');

        $this->get('/register')->assertNotFound();
        $this->assertSame(1, User::query()->count());
    }
}
