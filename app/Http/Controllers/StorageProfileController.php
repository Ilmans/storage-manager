<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStorageProfileRequest;
use App\Models\StorageProfile;
use App\Services\Storage\StorageProfileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StorageProfileController extends Controller
{
    public function index(Request $request): Response
    {
        $profiles = $request->user()->storageProfiles()
            ->orderByDesc('is_default')
            ->orderBy('name')
            ->get()
            ->map(fn (StorageProfile $profile) => [
                'id' => $profile->id,
                'name' => $profile->name,
                'driver' => $profile->driver,
                'bucket' => $profile->bucket,
                'region' => $profile->region,
                'endpoint' => $profile->endpoint,
                'prefix' => $profile->prefix,
                'path_style' => $profile->path_style,
                'is_default' => $profile->is_default,
                'is_active' => $profile->is_active,
            ]);

        return Inertia::render('storage/index', ['profiles' => $profiles]);
    }

    public function store(StoreStorageProfileRequest $request, StorageProfileService $profiles): RedirectResponse
    {
        $profiles->create(
            $request->user(),
            $request->validated(),
            $request->user()->storageProfiles()->doesntExist(),
        );

        return back();
    }

    public function setDefault(
        Request $request,
        StorageProfile $profile,
        StorageProfileService $profiles,
    ): RedirectResponse {
        $profiles->setDefault($request->user(), $profile);

        return back();
    }

    public function test(
        Request $request,
        StorageProfile $profile,
        StorageProfileService $profiles,
    ): RedirectResponse {
        $profiles->testConnection($request->user(), $profile);

        return back()->with('status', 'Storage connection verified.');
    }

    public function destroy(
        Request $request,
        StorageProfile $profile,
        StorageProfileService $profiles,
    ): RedirectResponse {
        $profiles->delete($request->user(), $profile);

        return back();
    }
}
