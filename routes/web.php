<?php

use App\Http\Controllers\PublicShareController;
use App\Http\Controllers\SetupController;
use App\Http\Controllers\ShareLinkController;
use App\Http\Controllers\StorageObjectController;
use App\Http\Controllers\StorageProfileController;
use App\Http\Middleware\EnsureInstalled;
use App\Models\InstallationState;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (InstallationState::query()->find(1)?->installed_at === null) {
        return redirect()->route('setup.create');
    }

    return auth()->check()
        ? redirect()->route('files.index')
        : redirect()->route('login');
})->name('home');

Route::get('/setup', [SetupController::class, 'create'])->name('setup.create');
Route::post('/setup', [SetupController::class, 'store'])->name('setup.store');

Route::get('/share/{token}', [PublicShareController::class, 'show'])
    ->middleware('throttle:120,1')->name('share.show');
Route::get('/share/{token}/preview', [PublicShareController::class, 'preview'])
    ->middleware('throttle:120,1')->name('share.preview');
Route::get('/share/{token}/download', [PublicShareController::class, 'download'])
    ->middleware('throttle:120,1')->name('share.download');

Route::middleware([EnsureInstalled::class, 'auth'])->group(function () {
    Route::redirect('/dashboard', '/files')->name('dashboard');
    Route::get('/files', [StorageObjectController::class, 'workspace'])->name('files.index');

    Route::get('/storage', [StorageProfileController::class, 'index'])->name('storage.index');
    Route::get('/storage/{profile}/browse', [StorageObjectController::class, 'browse'])->name('storage.browse');
    Route::get('/storage/{profile}/objects/download', [StorageObjectController::class, 'download'])->name('storage.objects.download');
    Route::patch('/storage/{profile}/objects/rename', [StorageObjectController::class, 'rename'])->name('storage.objects.rename');
    Route::delete('/storage/{profile}/objects', [StorageObjectController::class, 'destroy'])->name('storage.objects.destroy');
    Route::post('/storage/{profile}/objects/share', [StorageObjectController::class, 'share'])->name('storage.objects.share');
    Route::post('/storage/{profile}/folders', [StorageObjectController::class, 'createDirectory'])->name('storage.folders.store');
    Route::post('/storage/{profile}/objects/upload', [StorageObjectController::class, 'upload'])->name('storage.objects.upload');
    Route::post('/storage', [StorageProfileController::class, 'store'])->name('storage.store');
    Route::post('/storage/{profile}/default', [StorageProfileController::class, 'setDefault'])->name('storage.default');
    Route::post('/storage/{profile}/test', [StorageProfileController::class, 'test'])->name('storage.test');
    Route::delete('/storage/{profile}', [StorageProfileController::class, 'destroy'])->name('storage.destroy');

    Route::get('/shares', [ShareLinkController::class, 'index'])->name('shares.index');
    Route::delete('/shares/{share}', [ShareLinkController::class, 'revoke'])->name('shares.revoke');
});

require __DIR__.'/settings.php';
