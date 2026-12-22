<?php

namespace App\Http\Controllers;

use App\Models\ShareLink;
use App\Services\Sharing\ShareLinkService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ShareLinkController extends Controller
{
    public function index(Request $request): Response
    {
        $shares = $request->user()->shareLinks()
            ->with('file:id,name,mime_type,size')
            ->latest()
            ->get()
            ->map(fn (ShareLink $share) => [
                'id' => $share->id,
                'file' => $share->file,
                'expires_at' => $share->expires_at?->toISOString(),
                'revoked_at' => $share->revoked_at?->toISOString(),
                'allow_download' => $share->allow_download,
                'is_expired' => $share->expires_at !== null && $share->expires_at->isPast(),
                'created_at' => $share->created_at->toISOString(),
            ]);

        return Inertia::render('shares/index', ['shares' => $shares]);
    }

    public function revoke(Request $request, ShareLink $share, ShareLinkService $shares): RedirectResponse
    {
        $shares->revoke($request->user(), $share);

        return back();
    }
}
