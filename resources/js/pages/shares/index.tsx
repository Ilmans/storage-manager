import { Head, Link, router } from '@inertiajs/react';
import { Check, Copy, Link2, ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import ConfirmActionDialog from '@/components/confirm-action-dialog';
import WorkspaceButton from '@/components/workspace-button';
import WorkspaceLayout, {
    type WorkspaceProfile,
} from '@/components/workspace-layout';
import { useClipboard } from '@/hooks/use-clipboard';
import { formatBytes } from '@/lib/format-bytes';

type Share = {
    id: number;
    file: { name: string; mime_type: string; size: number };
    share_url: string | null;
    expires_at: string | null;
    revoked_at: string | null;
    allow_download: boolean;
    is_expired: boolean;
    created_at: string;
};

type Props = { shares: Share[]; profiles: WorkspaceProfile[] };

function formatDate(value: string | null): string {
    if (!value) return 'Never';

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(value));
}

export default function SharesIndex({ shares, profiles }: Props) {
    const [shareToRevoke, setShareToRevoke] = useState<Share | null>(null);
    const [revoking, setRevoking] = useState(false);
    const [copyErrorFor, setCopyErrorFor] = useState<number | null>(null);
    const [copiedText, copyToClipboard] = useClipboard();
    const activeCount = shares.filter(
        (share) => !share.revoked_at && !share.is_expired,
    ).length;
    const hasUnrecoverableActiveShare = shares.some(
        (share) => !share.revoked_at && !share.is_expired && !share.share_url,
    );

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
            <WorkspaceLayout
                activeSection="shares"
                profiles={profiles}
                pageTitle="Shared links"
            >
                <div className="pt-8 sm:pt-9">
                    <div className="flex flex-wrap items-start justify-between gap-5">
                        <div>
                            <h1 className="text-[27px] font-semibold tracking-[-0.035em] text-slate-950 sm:text-[30px]">
                                Shared links
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
                                Review access to the private copies you’ve
                                shared. Expired and revoked links no longer
                                grant access.
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900">
                            <span className="size-1.5 rounded-full bg-emerald-600" />{' '}
                            {activeCount} active
                        </span>
                    </div>

                    <section className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
                            <h2 className="text-sm font-semibold text-slate-900">
                                Shared files
                            </h2>
                            <span className="text-xs text-slate-500">
                                {shares.length} link
                                {shares.length === 1 ? '' : 's'}
                            </span>
                        </div>
                        {hasUnrecoverableActiveShare && (
                            <p
                                role="status"
                                className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs leading-5 text-slate-600 sm:px-6"
                            >
                                Some existing links cannot be copied because
                                their original tokens were stored only as
                                hashes. New links can be copied here.
                            </p>
                        )}
                        {shares.length ? (
                            <ul className="divide-y divide-slate-100">
                                {shares.map((share) => {
                                    const inactive =
                                        Boolean(share.revoked_at) ||
                                        share.is_expired;
                                    const shareUrl = share.share_url;

                                    return (
                                        <li
                                            key={share.id}
                                            className="px-5 py-5 transition-colors hover:bg-slate-50/70 sm:px-6"
                                        >
                                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.8fr)_repeat(3,minmax(0,1fr))_auto] lg:items-center">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                                                        <Link2 className="size-4" />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-medium text-slate-900">
                                                            {share.file.name}
                                                        </p>
                                                        <p className="mt-0.5 truncate text-xs text-slate-500">
                                                            {
                                                                share.file
                                                                    .mime_type
                                                            }{' '}
                                                            ·{' '}
                                                            {formatBytes(
                                                                share.file.size,
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-medium text-slate-500">
                                                        Created
                                                    </p>
                                                    <p className="mt-1 text-sm text-slate-700">
                                                        {formatDate(
                                                            share.created_at,
                                                        )}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-medium text-slate-500">
                                                        Expires
                                                    </p>
                                                    <p className="mt-1 text-sm text-slate-700">
                                                        {formatDate(
                                                            share.expires_at,
                                                        )}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[11px] font-medium text-slate-500">
                                                        Access
                                                    </p>
                                                    <p className="mt-1 text-sm text-slate-700">
                                                        {share.allow_download
                                                            ? 'Preview + download'
                                                            : 'Preview only'}
                                                    </p>
                                                </div>
                                                <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-1 lg:justify-end">
                                                    {inactive ? (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                                                            <XCircle className="size-3.5" />
                                                            {share.revoked_at
                                                                ? 'Revoked'
                                                                : 'Expired'}
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                                                            <span className="size-1.5 rounded-full bg-emerald-600" />
                                                            Active
                                                        </span>
                                                    )}
                                                    {!inactive && (
                                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                                            {shareUrl ? (
                                                                <WorkspaceButton
                                                                    tone="secondary"
                                                                    size="sm"
                                                                    type="button"
                                                                    onClick={async () => {
                                                                        setCopyErrorFor(
                                                                            null,
                                                                        );
                                                                        if (
                                                                            !(await copyToClipboard(
                                                                                shareUrl,
                                                                            ))
                                                                        ) {
                                                                            setCopyErrorFor(
                                                                                share.id,
                                                                            );
                                                                        }
                                                                    }}
                                                                >
                                                                    {copiedText ===
                                                                    shareUrl ? (
                                                                        <Check className="size-4" />
                                                                    ) : (
                                                                        <Copy className="size-4" />
                                                                    )}
                                                                    {copiedText ===
                                                                    shareUrl
                                                                        ? 'Copied'
                                                                        : 'Copy link'}
                                                                </WorkspaceButton>
                                                            ) : (
                                                                <span className="text-xs text-slate-500">
                                                                    Copy
                                                                    unavailable
                                                                </span>
                                                            )}
                                                            <WorkspaceButton
                                                                tone="danger"
                                                                size="sm"
                                                                type="button"
                                                                onClick={() =>
                                                                    revoke(
                                                                        share,
                                                                    )
                                                                }
                                                            >
                                                                Revoke
                                                            </WorkspaceButton>
                                                            {copyErrorFor ===
                                                                share.id && (
                                                                <p
                                                                    role="alert"
                                                                    className="basis-full text-right text-xs text-rose-700"
                                                                >
                                                                    Could not
                                                                    copy
                                                                    automatically.
                                                                    Copy the
                                                                    link
                                                                    manually.
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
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
                                <WorkspaceButton
                                    asChild
                                    tone="primary"
                                    size="lg"
                                    className="mt-5"
                                >
                                    <Link href="/files">Browse files</Link>
                                </WorkspaceButton>
                            </div>
                        )}
                    </section>

                    <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
                        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
                        Share tokens are hashed for lookup and encrypted at rest
                        so active links can be copied here.
                    </p>
                </div>
            </WorkspaceLayout>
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
