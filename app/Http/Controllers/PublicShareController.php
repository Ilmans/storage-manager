<?php

namespace App\Http\Controllers;

use App\Services\Files\FileManager;
use App\Services\Sharing\ShareLinkService;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;

class PublicShareController extends Controller
{
    public function show(string $token, ShareLinkService $shares): Response
    {
        $share = $shares->findActive($token);
        $file = $share->file;

        return Inertia::render('share', [
            'file' => [
                'name' => $file->name,
                'mime_type' => $file->mime_type,
                'size' => $file->size,
                'previewable' => in_array($file->mime_type, [
                    'image/jpeg',
                    'image/png',
                    'image/gif',
                    'image/webp',
                ], true),
            ],
            'expiresAt' => $share->expires_at?->toISOString(),
            'allowDownload' => $share->allow_download,
            'previewUrl' => route('share.preview', $token),
            'downloadUrl' => route('share.download', $token),
        ]);
    }

    public function preview(string $token, ShareLinkService $shares, FileManager $files): HttpResponse
    {
        $share = $shares->findActive($token);
        $file = $share->file;

        abort_unless(in_array($file->mime_type, [
            'image/jpeg',
            'image/png',
            'image/gif',
            'image/webp',
        ], true), 404);

        $stream = $files->openReadStream($file);

        return response()->stream(
            static function () use ($stream): void {
                try {
                    fpassthru($stream);
                } finally {
                    fclose($stream);
                }
            },
            200,
            [
                'Content-Type' => $file->mime_type,
                'Content-Disposition' => 'inline',
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
                'Content-Security-Policy' => "default-src 'none'; sandbox",
            ],
        );
    }

    public function download(string $token, ShareLinkService $shares, FileManager $files)
    {
        $share = $shares->findActive($token);
        abort_unless($share->allow_download, 404);

        $file = $share->file;
        $stream = $files->openReadStream($file);

        return response()->streamDownload(
            static function () use ($stream): void {
                try {
                    fpassthru($stream);
                } finally {
                    fclose($stream);
                }
            },
            $file->name,
            [
                'Content-Type' => $file->mime_type,
                'X-Content-Type-Options' => 'nosniff',
                'Cache-Control' => 'private, no-store',
            ],
        );
    }
}
