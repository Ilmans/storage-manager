<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreInstallationRequest;
use App\Models\InstallationState;
use App\Services\Installation\InstallationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class SetupController extends Controller
{
    public function create(): Response|RedirectResponse
    {
        if (InstallationState::query()->find(1)?->installed_at !== null) {
            return redirect()->route('login');
        }

        return Inertia::render('setup');
    }

    public function store(
        StoreInstallationRequest $request,
        InstallationService $installation,
    ): RedirectResponse {
        $owner = $installation->install($request->validated());

        Auth::login($owner);
        $request->session()->regenerate();

        return redirect()->route('files.index');
    }
}
