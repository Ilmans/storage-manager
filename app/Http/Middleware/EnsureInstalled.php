<?php

namespace App\Http\Middleware;

use App\Models\InstallationState;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureInstalled
{
    public function handle(Request $request, Closure $next): Response
    {
        $state = InstallationState::query()->find(1);

        if ($state?->installed_at === null) {
            return redirect()->route('setup.create');
        }

        if ($request->user() !== null && $request->user()->id !== $state->owner_id) {
            abort(403);
        }

        return $next($request);
    }
}
