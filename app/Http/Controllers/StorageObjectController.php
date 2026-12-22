<?php

namespace App\Http\Controllers;

use App\Http\Requests\CreateStorageDirectoryRequest;
use App\Http\Requests\DeleteStorageObjectRequest;
use App\Http\Requests\RenameStorageObjectRequest;
use App\Http\Requests\ShareStorageObjectRequest;
use App\Http\Requests\UploadStorageObjectRequest;
use App\Models\StorageProfile;
use App\Services\Sharing\StorageObjectSharingService;
use App\Services\Storage\StorageObjectManager;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class StorageObjectController extends Controller
{
    public function workspace(Request $request, StorageObjectManager $objects): Response
    {
        $owner = $request->user();
        $storageProfiles = $owner->storageProfiles()
            ->orderByDesc('is_default')
            ->orderBy('name')
            ->get();
        $requestedProfileId = $request->query('profile');

        if ($requestedProfileId !== null && ! is_string($requestedProfileId)) {
            abort(404);
        }

        $profile = $requestedProfileId !== null
            ? $storageProfiles->firstWhere('id', (int) $requestedProfileId)
            : $storageProfiles->first(fn (StorageProfile $item): bool => $item->is_active);

        if ($requestedProfileId !== null && $profile === null) {
            abort(404);
        }

        if ($profile !== null && ! $profile->is_active) {
            abort(404);
        }

        $path = $request->query('path', '');
        abort_unless(is_string($path), 404);
        $path = $objects->normalizePath($path);
        $entries = $profile === null ? [] : $objects->list($owner, $profile, $path);
        $files = array_filter($entries, static fn (array $entry): bool => $entry['type'] === 'file');
        $folders = array_filter($entries, static fn (array $entry): bool => $entry['type'] === 'directory');

        $breadcrumbs = [];
        $currentPath = '';
        foreach (array_filter(explode('/', $path), static fn (string $part): bool => $part !== '') as $segment) {
            $currentPath = $currentPath === '' ? $segment : $currentPath.'/'.$segment;
            $breadcrumbs[] = ['name' => $segment, 'path' => $currentPath];
        }

        return Inertia::render('files/index', [
            'profiles' => $storageProfiles->map(fn (StorageProfile $item) => [
                'id' => $item->id,
                'name' => $item->name,
                'driver' => $item->driver,
                'is_default' => $item->is_default,
                'is_active' => $item->is_active,
            ])->values(),
            'profile' => $profile === null ? null : [
                'id' => $profile->id,
                'name' => $profile->name,
                'driver' => $profile->driver,
                'is_default' => $profile->is_default,
            ],
            'entries' => $entries,
            'path' => $path,
            'breadcrumbs' => $breadcrumbs,
            'fileCount' => count($files),
            'folderCount' => count($folders),
            'usedBytes' => array_sum(array_column($files, 'size')),
            'canShare' => $owner->storageProfiles()
                ->where('driver', 'local')
                ->where('is_active', true)
                ->exists(),
        ]);
    }

    public function browse(
        Request $request,
        StorageProfile $profile,
        StorageObjectManager $objects,
    ): RedirectResponse {
        abort_unless($profile->owner_id === $request->user()->id, 404);
        $path = $request->query('path', '');
        abort_unless(is_string($path), 404);
        $path = $objects->normalizePath($path);

        return redirect()->route('files.index', array_filter([
            'profile' => $profile->id,
            'path' => $path ?: null,
        ]));
    }

    public function download(
        Request $request,
        StorageProfile $profile,
        StorageObjectManager $objects,
    ): StreamedResponse {
        abort_unless($profile->owner_id === $request->user()->id, 404);
        $path = $request->query('path');
        abort_unless(is_string($path), 404);

        $stream = $objects->openReadStream($request->user(), $profile, $path);
        $name = basename($path);

        return response()->streamDownload(
            static function () use ($stream): void {
                try {
                    fpassthru($stream);
                } finally {
                    fclose($stream);
                }
            },
            $name,
            [
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ],
        );
    }

    public function rename(
        RenameStorageObjectRequest $request,
        StorageProfile $profile,
        StorageObjectManager $objects,
    ): RedirectResponse {
        abort_unless($profile->owner_id === $request->user()->id, 404);
        $data = $request->validated();
        $objects->rename($request->user(), $profile, $data['path'], $data['name'], $data['type']);

        return back()->with('status', 'Storage item renamed.');
    }

    public function createDirectory(
        CreateStorageDirectoryRequest $request,
        StorageProfile $profile,
        StorageObjectManager $objects,
    ): RedirectResponse {
        abort_unless($profile->owner_id === $request->user()->id, 404);
        $data = $request->validated();
        $objects->createDirectory(
            $request->user(),
            $profile,
            $data['path'] ?? '',
            $data['name'],
        );

        return back()->with('status', 'Folder created in storage.');
    }

    public function upload(
        UploadStorageObjectRequest $request,
        StorageProfile $profile,
        StorageObjectManager $objects,
    ): RedirectResponse {
        abort_unless($profile->owner_id === $request->user()->id, 404);
        $file = $request->file('file');
        if (! $file instanceof UploadedFile) {
            throw ValidationException::withMessages(['file' => 'Choose a file to upload.']);
        }

        $data = $request->validated();
        $objects->upload($request->user(), $profile, $file, $data['path'] ?? '');

        return back()->with('status', 'File uploaded to storage.');
    }

    public function destroy(
        DeleteStorageObjectRequest $request,
        StorageProfile $profile,
        StorageObjectManager $objects,
    ): RedirectResponse {
        abort_unless($profile->owner_id === $request->user()->id, 404);
        $data = $request->validated();
        $objects->delete($request->user(), $profile, $data['path'], $data['type']);

        return back()->with('status', 'Storage item deleted.');
    }

    public function share(
        ShareStorageObjectRequest $request,
        StorageProfile $profile,
        StorageObjectSharingService $sharing,
    ): RedirectResponse {
        abort_unless($profile->owner_id === $request->user()->id, 404);
        $data = $request->validated();
        $created = $sharing->createForStorageObject(
            $request->user(),
            $profile,
            $data['path'],
            isset($data['expires_at']) ? Carbon::parse($data['expires_at']) : null,
            (bool) ($data['allow_download'] ?? true),
        );

        return back()
            ->with('share_url', url('/share/'.$created['token']))
            ->with('status', 'A private local copy was created for this share.');
    }
}
