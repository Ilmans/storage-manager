import { Head, router } from '@inertiajs/react';
import { Link2, ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import ConfirmActionDialog from '@/components/confirm-action-dialog';
import { formatBytes } from '@/lib/format-bytes';

type Share = {
    id: number;
    file: { name: string; mime_type: string; size: number };
    expires_at: string | null;
    revoked_at: string | null;
    allow_download: boolean;
    is_expired: boolean;
    created_at: string;
};

type Props = { shares: Share[] };

function formatDate(value: string | null): string {
    if (!value) return 'Never';

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

export default function SharesIndex({ shares }: Props) {
    const [shareToRevoke, setShareToRevoke] = useState<Share | null>(null);
    const [revoking, setRevoking] = useState(false);
    const activeCount = shares.filter(
        (share) => !share.revoked_at && !share.is_expired,
    ).length;

    function revoke(share: Share) {
        setShareToRevoke(share);
    }

    function confirmRevoke() {
        if (!shareToRevoke) {
            return;
        }

        setRevoking(true);
        router.delete(`/shares/${shareToRevoke.id}`, {
            preserveScroll: true,
            onSuccess: () => setShareToRevoke(null),
            onFinish: () => setRevoking(false),
        });
    }

    return (
        <>
            <Head title="Shared links" />
            <main className="min-h-[calc(100vh-4rem)] bg-[#f7f8f7] px-5 py-8 sm:px-7 lg:px-9">
                <div className="mx-auto max-w-6xl">
                    <div className="flex flex-wrap items-start justify-between gap-5">
                        <div>
                            <h1 className="text-[26px] font-semibold tracking-[-0.035em] text-slate-950">
                                Shared links
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
                                Review links you’ve created. Expired and revoked
                                links no longer grant access.
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900">
                            <span className="size-1.5 rounded-full bg-emerald-600" />{' '}
                            {activeCount} active
                        </span>
                    </div>

                    <section className="mt-7 overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="border-b border-slate-200 px-5 py-4">
                            <h2 className="text-sm font-semibold text-slate-900">
                                Link activity
                            </h2>
                        </div>
                        {shares.length ? (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[760px] border-collapse text-left">
                                    <thead>
                                        <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold tracking-[0.08em] text-slate-500 uppercase">
                                            <th className="px-5 py-3">File</th>
                                            <th className="px-4 py-3">
                                                Created
                                            </th>
                                            <th className="px-4 py-3">
                                                Expires
                                            </th>
                                            <th className="px-4 py-3">
                                                Access
                                            </th>
                                            <th className="px-5 py-3 text-right">
                                                Status
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {shares.map((share) => {
                                            const inactive =
                                                Boolean(share.revoked_at) ||
                                                share.is_expired;
                                            return (
                                                <tr
                                                    key={share.id}
                                                    className="group hover:bg-slate-50/80"
                                                >
                                                    <td className="px-5 py-4">
                                                        <div className="flex min-w-0 items-center gap-3">
                                                            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                                                                <Link2 className="size-4" />
                                                            </span>
                                                            <div className="min-w-0">
                                                                <p className="truncate text-sm font-medium text-slate-900">
                                                                    {
                                                                        share
                                                                            .file
                                                                            .name
                                                                    }
                                                                </p>
                                                                <p className="mt-0.5 text-xs text-slate-500">
                                                                    {
                                                                        share
                                                                            .file
                                                                            .mime_type
                                                                    }{' '}
                                                                    ·{' '}
                                                                    {formatBytes(
                                                                        share
                                                                            .file
                                                                            .size,
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-slate-600">
                                                        {formatDate(
                                                            share.created_at,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-slate-600">
                                                        {formatDate(
                                                            share.expires_at,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-slate-600">
                                                        {share.allow_download
                                                            ? 'Preview + download'
                                                            : 'Preview only'}
                                                    </td>
                                                    <td className="px-5 py-4 text-right">
                                                        {inactive ? (
                                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                                                                <XCircle className="size-3.5" />{' '}
                                                                {share.revoked_at
                                                                    ? 'Revoked'
                                                                    : 'Expired'}
                                                            </span>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    revoke(
                                                                        share,
                                                                    )
                                                                }
                                                                className="rounded-lg px-3 py-2 text-xs font-semibold text-rose-700 opacity-70 transition hover:bg-rose-50 hover:opacity-100"
                                                            >
                                                                Revoke link
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <div className="px-6 py-16 text-center">
                                <span className="mx-auto grid size-12 place-items-center rounded-xl bg-slate-100 text-slate-500">
                                    <Link2 className="size-5" />
                                </span>
                                <h3 className="mt-4 text-sm font-semibold text-slate-900">
                                    No shared links yet
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                    Create a link from any file in your vault.
                                    You can set an expiry and revoke it at any
                                    time.
                                </p>
                                <a
                                    href="/files"
                                    className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white hover:bg-emerald-800"
                                >
                                    Browse files
                                </a>
                            </div>
                        )}
                    </section>

                    <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
                        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
                        Share tokens are stored as one-way hashes. A new URL is
                        shown only when you create the link.
                    </p>
                </div>
            </main>
            <ConfirmActionDialog
                open={shareToRevoke !== null}
                onOpenChange={(open) => !open && setShareToRevoke(null)}
                title="Revoke share link?"
                description={`Anyone using the link for “${shareToRevoke?.file.name ?? 'this file'}” will lose access. The private local copy remains in storage.`}
                confirmLabel="Revoke link"
                pending={revoking}
                onConfirm={confirmRevoke}
            />
        </>
    );
}
