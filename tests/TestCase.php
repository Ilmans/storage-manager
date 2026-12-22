<?php

namespace Tests;

use App\Models\InstallationState;
use App\Models\User;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Laravel\Fortify\Features;

abstract class TestCase extends BaseTestCase
{
    protected function skipUnlessFortifyHas(string $feature, ?string $message = null): void
    {
        if (! Features::enabled($feature)) {
            $this->markTestSkipped($message ?? "Fortify feature [{$feature}] is not enabled.");
        }
    }

    protected function markInstalled(User $owner): void
    {
        InstallationState::query()->findOrFail(1)->update([
            'owner_id' => $owner->id,
            'installed_at' => now(),
        ]);
    }
}
