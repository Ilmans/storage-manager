import { type FormEvent, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowDownToLine,
    Check,
    ChevronRight,
    Cloud,
    File,
    FileArchive,
    FileImage,
    FileText,
    Folder,
    FolderPlus,
    HardDrive,
    Link2,
    LoaderCircle,
    Menu,
    MoreHorizontal,
    Pencil,
    Plus,
    Search,
    Settings2,
    Share2,
    ShieldCheck,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import ConfirmActionDialog from '@/components/confirm-action-dialog';
import InputError from '@/components/input-error';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatBytes } from '@/lib/format-bytes';

type Profile = {
    id: number;
    name: string;
    driver: 'local' | 's3';
    is_default: boolean;
    is_active: boolean;
};

type ActiveProfile = Omit<Profile, 'is_active'>;

type StorageEntry = {
    name: string;
    path: string;
    type: 'file' | 'directory';
    mime_type: string | null;
    size: number;
    updated_at: string | null;
    is_managed: boolean;
};

type Breadcrumb = {
    name: string;
    path: string;
};

type Props = {
    profiles: Profile[];
    profile: ActiveProfile | null;
    entries: StorageEntry[];
    path: string;
    breadcrumbs: Breadcrumb[];
    fileCount: number;
    folderCount: number;
    usedBytes: number;
    canShare: boolean;
    flash?: { shareUrl?: string | null; status?: string | null };
    errors?: Record<string, string>;
};

const fieldClass =
    'h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15';
const secondaryButton =
    'inline-flex h-10 items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 disabled:cursor-not-allowed disabled:opacity-50';

function formatDate(value: string | null): string {
    if (!value) {
        return 'Date unavailable';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return 'Date unavailable';
    }

    return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    }).format(date);
}

function FileGlyph({ mime }: { mime: string | null }) {
    if (mime?.startsWith('image/')) {
        return <FileImage className="size-7 text-violet-700" />;
    }

    if (mime?.includes('zip') || mime?.includes('compressed')) {
        return <FileArchive className="size-7 text-amber-700" />;
    }

    if (mime?.includes('pdf') || mime?.startsWith('text/')) {
        return <FileText className="size-7 text-sky-700" />;
    }

    return <File className="size-7 text-slate-600" />;
}

function EntryCard({
    entry,
    profileId,
    canShare,
    onOpen,
    onRename,
    onDelete,
    onShare,
}: {
    entry: StorageEntry;
    profileId: number;
    canShare: boolean;
    onOpen: (path: string) => void;
    onRename: (entry: StorageEntry) => void;
    onDelete: (entry: StorageEntry) => void;
    onShare: (entry: StorageEntry) => void;
}) {
    const isFolder = entry.type === 'directory';

    return (
        <article className="group relative min-w-0 rounded-xl border border-slate-200 bg-white p-4 transition duration-150 hover:border-slate-300 hover:shadow-[0_8px_24px_-18px_rgba(15,23,42,0.28)]">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button
                        type="button"
                        className="absolute top-3 right-3 grid size-9 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:outline-none"
                        aria-label={`Actions for ${entry.name}`}
                    >
                        <MoreHorizontal className="size-[18px]" />
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                    {!isFolder && (
                        <>
                            <DropdownMenuItem asChild>
                                <a
                                    href={`/storage/${profileId}/objects/download?path=${encodeURIComponent(entry.path)}`}
                                >
                                    <ArrowDownToLine className="mr-2 size-4" />
                                    Download
                                </a>
                            </DropdownMenuItem>
                            <DropdownMenuItem
                                onSelect={() => onShare(entry)}
                                disabled={!canShare}
                            >
                                <Share2 className="mr-2 size-4" />
                                Copy to local & share
                            </DropdownMenuItem>
                        </>
                    )}
                    <DropdownMenuItem onSelect={() => onRename(entry)}>
                        <Pencil className="mr-2 size-4" />
                        Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onSelect={() => onDelete(entry)}
                        className="text-rose-700 focus:text-rose-700"
                    >
                        <Trash2 className="mr-2 size-4" />
                        Delete
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <button
                type="button"
                onClick={() => isFolder && onOpen(entry.path)}
                disabled={!isFolder}
                className={`flex w-full flex-col items-start text-left focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:outline-none ${isFolder ? 'cursor-pointer' : 'cursor-default'}`}
                aria-label={isFolder ? `Open ${entry.name}` : undefined}
            >
                <span
                    className={`grid size-[58px] place-items-center rounded-xl ${isFolder ? 'bg-sky-50' : entry.mime_type?.startsWith('image/') ? 'bg-violet-50' : 'bg-slate-50'}`}
                >
                    {isFolder ? (
                        <Folder className="size-8 fill-sky-200 text-sky-700" />
                    ) : (
                        <FileGlyph mime={entry.mime_type} />
                    )}
                </span>
                <span className="mt-4 block w-full truncate pr-9 text-[15px] font-semibold text-slate-900">
                    {entry.name}
                </span>
                <span className="mt-1 flex w-full items-center gap-1.5 truncate text-[13px] text-slate-500">
                    {isFolder ? (
                        'Folder'
                    ) : (
                        <>
                            {formatBytes(entry.size)}
                            <span aria-hidden="true">·</span>
                            {entry.mime_type || 'File'}
                        </>
                    )}
                </span>
            </button>
            <div className="mt-4 flex min-h-6 items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="truncate">
                    Modified {formatDate(entry.updated_at)}
                </span>
                {entry.is_managed && (
                    <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-1 font-medium text-indigo-800">
                        Share copy
                    </span>
                )}
            </div>
        </article>
    );
}

export default function FilesIndex({
    profiles,
    profile,
    entries,
    path,
    breadcrumbs,
    fileCount,
    folderCount,
    usedBytes,
    canShare,
    flash,
}: Props) {
    const page = usePage<Props>().props;
    const [search, setSearch] = useState('');
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('Loading storage…');
    const [folderDialogOpen, setFolderDialogOpen] = useState(false);
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
    const [renameTarget, setRenameTarget] = useState<StorageEntry | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StorageEntry | null>(null);
    const [shareTarget, setShareTarget] = useState<StorageEntry | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [expiryDays, setExpiryDays] = useState('7');

    const folderForm = useForm({ name: '' });
    const uploadForm = useForm<{ file: globalThis.File | null }>({
        file: null,
    });
    const renameForm = useForm({
        path: '',
        name: '',
        type: 'file' as StorageEntry['type'],
    });
    const shareForm = useForm({
        path: '',
        expires_at: '',
        allow_download: true,
    });

    const normalizedSearch = search.trim().toLocaleLowerCase();
    const filteredFolders = entries.filter(
        (entry) =>
            entry.type === 'directory' &&
            entry.name.toLocaleLowerCase().includes(normalizedSearch),
    );
    const filteredFiles = entries.filter(
        (entry) =>
            entry.type === 'file' &&
            entry.name.toLocaleLowerCase().includes(normalizedSearch),
    );

    function visit(pathname: string, message: string) {
        if (!profile) {
            return;
        }

        setLoadingMessage(message);
        setIsLoading(true);
        router.get(
            '/files',
            {
                profile: profile.id,
                ...(pathname ? { path: pathname } : {}),
            },
            {
                preserveState: true,
                preserveScroll: false,
                onSuccess: () => {
                    setSearch('');
                    setMobileNavOpen(false);
                },
                onFinish: () => setIsLoading(false),
            },
        );
    }

    function switchProfile(nextProfile: Profile) {
        if (!nextProfile.is_active || nextProfile.id === profile?.id) {
            return;
        }

        setLoadingMessage(`Opening ${nextProfile.name}…`);
        setIsLoading(true);
        setSearch('');
        setMobileNavOpen(false);
        router.get(
            '/files',
            { profile: nextProfile.id },
            {
                preserveState: true,
                preserveScroll: false,
                onFinish: () => setIsLoading(false),
            },
        );
    }

    function submitFolder(event: FormEvent) {
        event.preventDefault();
        if (!profile) {
            return;
        }

        folderForm.transform((data) => ({ ...data, path }));
        folderForm.post(`/storage/${profile.id}/folders`, {
            preserveScroll: true,
            onSuccess: () => {
                folderForm.reset();
                setFolderDialogOpen(false);
            },
        });
    }

    function submitUpload(event: FormEvent) {
        event.preventDefault();
        if (!profile || !uploadForm.data.file) {
            return;
        }

        uploadForm.transform((data) => ({ ...data, path }));
        uploadForm.post(`/storage/${profile.id}/objects/upload`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                uploadForm.reset();
                setUploadDialogOpen(false);
            },
        });
    }

    function openRename(entry: StorageEntry) {
        renameForm.clearErrors();
        renameForm.setData({
            path: entry.path,
            name: entry.name,
            type: entry.type,
        });
        setRenameTarget(entry);
    }

    function submitRename(event: FormEvent) {
        event.preventDefault();
        if (!profile) {
            return;
        }

        renameForm.patch(`/storage/${profile.id}/objects/rename`, {
            preserveScroll: true,
            onSuccess: () => setRenameTarget(null),
        });
    }

    function deleteEntry() {
        if (!profile || !deleteTarget) {
            return;
        }

        setDeleteProcessing(true);
        router.delete(`/storage/${profile.id}/objects`, {
            data: {
                path: deleteTarget.path,
                type: deleteTarget.type,
            },
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleteProcessing(false),
        });
    }

    function openShare(entry: StorageEntry) {
        shareForm.clearErrors();
        shareForm.setData({
            path: entry.path,
            expires_at: '',
            allow_download: true,
        });
        setExpiryDays('7');
        setShareTarget(entry);
    }

    function submitShare(event: FormEvent) {
        event.preventDefault();
        if (!profile) {
            return;
        }

        const expiresAt =
            expiryDays === 'never'
                ? ''
                : new Date(
                      Date.now() + Number(expiryDays) * 24 * 60 * 60 * 1000,
                  ).toISOString();

        shareForm.transform((data) => ({ ...data, expires_at: expiresAt }));
        shareForm.post(`/storage/${profile.id}/objects/share`, {
            preserveScroll: true,
            onSuccess: () => setShareTarget(null),
        });
    }

    const profileError =
        page.errors?.profile ||
        page.errors?.path ||
        page.errors?.file ||
        page.errors?.name;

    return (
        <>
            <Head title="Files" />
            <div className="min-h-screen bg-[#f7f8fb] text-slate-900">
                {mobileNavOpen && (
                    <button
                        type="button"
                        aria-label="Close navigation"
                        onClick={() => setMobileNavOpen(false)}
                        className="fixed inset-0 z-40 bg-slate-950/25 md:hidden"
                    />
                )}
                <aside
                    className={`fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-slate-200 bg-white transition-transform duration-200 md:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}
                >
                    <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-6">
                        <span className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-white">
                            <Cloud className="size-5" />
                        </span>
                        <div>
                            <p className="text-[16px] font-bold tracking-[-0.025em] text-slate-950">
                                MPVault
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Personal workspace
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setMobileNavOpen(false)}
                            className="ml-auto grid size-9 place-items-center rounded-md text-slate-500 hover:bg-slate-100 md:hidden"
                            aria-label="Close navigation"
                        >
                            <X className="size-4" />
                        </button>
                    </div>

                    <nav
                        aria-label="Main navigation"
                        className="space-y-1 px-3 py-5"
                    >
                        <Link
                            href="/files"
                            onClick={() => setMobileNavOpen(false)}
                            aria-current="page"
                            className="flex h-11 items-center gap-3 rounded-lg bg-indigo-50 px-3 text-sm font-semibold text-indigo-900"
                        >
                            <Folder className="size-[18px]" />
                            My files
                        </Link>
                        <Link
                            href="/shares"
                            onClick={() => setMobileNavOpen(false)}
                            className="flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
                        >
                            <Link2 className="size-[18px]" />
                            Shared links
                        </Link>
                    </nav>

                    <div className="flex items-center justify-between px-6 pt-3 pb-2">
                        <h2 className="text-xs font-semibold text-slate-500">
                            Storage locations
                        </h2>
                        <Link
                            href="/storage"
                            className="grid size-8 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                            aria-label="Manage storage locations"
                            title="Manage storage locations"
                        >
                            <Settings2 className="size-4" />
                        </Link>
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                        {profiles.length ? (
                            <div className="space-y-1">
                                {profiles.map((item) => {
                                    const selected = item.id === profile?.id;
                                    const Icon =
                                        item.driver === 'local'
                                            ? HardDrive
                                            : Cloud;

                                    return (
                                        <button
                                            key={item.id}
                                            type="button"
                                            disabled={!item.is_active}
                                            onClick={() => switchProfile(item)}
                                            aria-current={
                                                selected
                                                    ? 'location'
                                                    : undefined
                                            }
                                            className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left transition focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${selected ? 'bg-slate-100 text-slate-950' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}
                                        >
                                            <Icon
                                                className={`size-[18px] shrink-0 ${selected ? 'text-indigo-700' : 'text-slate-500'}`}
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate text-[13px] font-medium">
                                                    {item.name}
                                                </span>
                                                <span className="mt-0.5 block text-[11px] text-slate-500">
                                                    {item.driver === 'local'
                                                        ? 'Local storage'
                                                        : 'S3-compatible'}
                                                </span>
                                            </span>
                                            {item.is_default && (
                                                <span
                                                    className="size-1.5 shrink-0 rounded-full bg-indigo-500"
                                                    title="Default location"
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="px-3 py-3 text-sm leading-6 text-slate-500">
                                Connect a storage location to start browsing.
                            </p>
                        )}
                        <Link
                            href="/storage"
                            onClick={() => setMobileNavOpen(false)}
                            className="mt-3 flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
                        >
                            <Plus className="size-4" />
                            Add a location
                        </Link>
                    </div>

                    <div className="border-t border-slate-100 px-5 py-4">
                        <p className="flex items-start gap-2.5 text-xs leading-5 text-slate-500">
                            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />
                            Files stay in their connected storage. Only share
                            copies are catalogued.
                        </p>
                    </div>
                </aside>

                <main className="min-h-screen md:pl-[264px]">
                    <div className="mx-auto max-w-[1680px] px-5 pb-12 sm:px-8 lg:px-10">
                        <div className="flex h-[68px] items-center gap-3 border-b border-slate-200/80 md:hidden">
                            <button
                                type="button"
                                onClick={() => setMobileNavOpen(true)}
                                className="grid size-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-700"
                                aria-label="Open navigation"
                                aria-expanded={mobileNavOpen}
                            >
                                <Menu className="size-[18px]" />
                            </button>
                            <span className="truncate text-sm font-semibold text-slate-900">
                                {profile?.name ?? 'MPVault'}
                            </span>
                        </div>

                        <div className="pt-7 sm:pt-9">
                            {profile && (
                                <nav
                                    aria-label="Current folder"
                                    className="mb-5 flex min-w-0 items-center gap-2 overflow-x-auto text-sm whitespace-nowrap"
                                >
                                    <Link
                                        href={`/files?profile=${profile.id}`}
                                        className={
                                            path
                                                ? 'text-slate-500 transition hover:text-indigo-800'
                                                : 'font-semibold text-slate-900'
                                        }
                                    >
                                        {profile.name}
                                    </Link>
                                    {breadcrumbs.map((item, index) => (
                                        <span
                                            key={item.path}
                                            className="flex min-w-0 items-center gap-2"
                                        >
                                            <ChevronRight className="size-4 shrink-0 text-slate-400" />
                                            {index ===
                                            breadcrumbs.length - 1 ? (
                                                <span className="max-w-48 truncate font-semibold text-slate-900">
                                                    {item.name}
                                                </span>
                                            ) : (
                                                <Link
                                                    href={`/files?profile=${profile.id}&path=${encodeURIComponent(item.path)}`}
                                                    className="max-w-40 truncate text-slate-500 transition hover:text-indigo-800"
                                                >
                                                    {item.name}
                                                </Link>
                                            )}
                                        </span>
                                    ))}
                                </nav>
                            )}

                            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h1 className="truncate text-[27px] font-semibold tracking-[-0.035em] text-slate-950 sm:text-[30px]">
                                            {profile?.name ?? 'Your files'}
                                        </h1>
                                        {profile && (
                                            <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600">
                                                {profile.driver === 'local' ? (
                                                    <HardDrive className="size-3.5" />
                                                ) : (
                                                    <Cloud className="size-3.5" />
                                                )}
                                                {profile.driver === 'local'
                                                    ? 'Local'
                                                    : 'S3-compatible'}
                                            </span>
                                        )}
                                    </div>
                                    {profile ? (
                                        <p className="mt-2 text-sm text-slate-600">
                                            {folderCount} folder
                                            {folderCount === 1
                                                ? ''
                                                : 's'} ·{' '}
                                            {fileCount} file
                                            {fileCount === 1 ? '' : 's'} ·{' '}
                                            {formatBytes(usedBytes)} in this
                                            location
                                        </p>
                                    ) : (
                                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                                            Connect a local or S3-compatible
                                            location to browse its live files.
                                        </p>
                                    )}
                                </div>

                                {profile && (
                                    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setFolderDialogOpen(true)
                                            }
                                            className={secondaryButton}
                                        >
                                            <FolderPlus className="size-4" />
                                            New folder
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setUploadDialogOpen(true)
                                            }
                                            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-slate-900/30 focus-visible:outline-none disabled:opacity-50"
                                        >
                                            <Upload className="size-4" />
                                            Upload
                                        </button>
                                    </div>
                                )}
                            </div>

                            {flash?.shareUrl && (
                                <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950">
                                    <Check className="size-4 shrink-0 text-indigo-700" />
                                    <span className="font-semibold">
                                        Local share copy created.
                                    </span>
                                    <a
                                        href={flash.shareUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="min-w-0 break-all underline decoration-indigo-300 underline-offset-4"
                                    >
                                        {flash.shareUrl}
                                    </a>
                                </div>
                            )}
                            {flash?.status && !flash.shareUrl && (
                                <p className="mt-6 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700">
                                    {flash.status}
                                </p>
                            )}
                            {profileError && (
                                <p
                                    role="alert"
                                    className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
                                >
                                    {profileError}
                                </p>
                            )}

                            {profile ? (
                                <>
                                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                                        <div>
                                            <h2 className="text-lg font-semibold tracking-[-0.02em] text-slate-950">
                                                Contents
                                            </h2>
                                            <p className="mt-1 text-sm text-slate-500">
                                                Live items from{' '}
                                                {profile.driver === 'local'
                                                    ? 'private local storage'
                                                    : 'your connected bucket'}
                                                .
                                            </p>
                                        </div>
                                        <label className="relative w-full sm:w-64">
                                            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                                            <input
                                                type="search"
                                                value={search}
                                                onChange={(event) =>
                                                    setSearch(
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="Search this folder"
                                                aria-label="Search this folder"
                                                className={`${fieldClass} pl-9`}
                                            />
                                        </label>
                                    </div>

                                    {filteredFolders.length > 0 && (
                                        <section className="mt-7">
                                            <div className="mb-4 flex items-baseline justify-between gap-4">
                                                <h3 className="text-[17px] font-semibold text-slate-900">
                                                    Folders
                                                </h3>
                                                <span className="text-sm text-slate-500">
                                                    {filteredFolders.length}
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                                {filteredFolders.map(
                                                    (entry) => (
                                                        <EntryCard
                                                            key={entry.path}
                                                            entry={entry}
                                                            profileId={
                                                                profile.id
                                                            }
                                                            canShare={canShare}
                                                            onOpen={(
                                                                folderPath,
                                                            ) =>
                                                                visit(
                                                                    folderPath,
                                                                    'Opening folder…',
                                                                )
                                                            }
                                                            onRename={
                                                                openRename
                                                            }
                                                            onDelete={
                                                                setDeleteTarget
                                                            }
                                                            onShare={openShare}
                                                        />
                                                    ),
                                                )}
                                            </div>
                                        </section>
                                    )}

                                    {filteredFiles.length > 0 && (
                                        <section className="mt-9">
                                            <div className="mb-4 flex items-baseline justify-between gap-4">
                                                <h3 className="text-[17px] font-semibold text-slate-900">
                                                    Files
                                                </h3>
                                                <span className="text-sm text-slate-500">
                                                    {filteredFiles.length}
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                                {filteredFiles.map((entry) => (
                                                    <EntryCard
                                                        key={entry.path}
                                                        entry={entry}
                                                        profileId={profile.id}
                                                        canShare={canShare}
                                                        onOpen={(folderPath) =>
                                                            visit(
                                                                folderPath,
                                                                'Opening folder…',
                                                            )
                                                        }
                                                        onRename={openRename}
                                                        onDelete={
                                                            setDeleteTarget
                                                        }
                                                        onShare={openShare}
                                                    />
                                                ))}
                                            </div>
                                        </section>
                                    )}

                                    {entries.length === 0 ? (
                                        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                                            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-slate-50 text-slate-500">
                                                <Folder className="size-7" />
                                            </span>
                                            <h3 className="mt-5 text-base font-semibold text-slate-900">
                                                This folder is empty
                                            </h3>
                                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                                                Create a folder or upload a file
                                                directly to this storage
                                                location.
                                            </p>
                                            <div className="mt-5 flex justify-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setFolderDialogOpen(
                                                            true,
                                                        )
                                                    }
                                                    className={secondaryButton}
                                                >
                                                    <FolderPlus className="size-4" />
                                                    New folder
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setUploadDialogOpen(
                                                            true,
                                                        )
                                                    }
                                                    className="inline-flex h-10 items-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
                                                >
                                                    <Upload className="size-4" />
                                                    Upload
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        filteredFolders.length === 0 &&
                                        filteredFiles.length === 0 && (
                                            <p className="mt-8 rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
                                                No items match “{search}”.
                                            </p>
                                        )
                                    )}
                                </>
                            ) : (
                                <section className="mt-9 rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
                                    <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-700">
                                        <HardDrive className="size-7" />
                                    </span>
                                    <h2 className="mt-5 text-lg font-semibold text-slate-950">
                                        Connect a storage location
                                    </h2>
                                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
                                        MPVault reads and manages files directly
                                        in your selected provider. Your ordinary
                                        files and folders are not copied into
                                        the database.
                                    </p>
                                    <Link
                                        href="/storage"
                                        className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800"
                                    >
                                        <Plus className="size-4" />
                                        Connect storage
                                    </Link>
                                </section>
                            )}
                        </div>
                    </div>
                </main>

                {isLoading && (
                    <div
                        role="status"
                        aria-live="polite"
                        aria-label={loadingMessage}
                        className="fixed inset-0 z-[100] grid place-items-center bg-white/90 px-6"
                    >
                        <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-[0_18px_50px_-30px_rgba(15,23,42,0.35)]">
                            <span className="mx-auto grid size-12 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                                <LoaderCircle className="size-6 animate-spin" />
                            </span>
                            <p className="mt-4 text-base font-semibold text-slate-950">
                                {loadingMessage}
                            </p>
                            <p className="mt-1.5 text-sm text-slate-500">
                                Fetching the latest contents from storage.
                            </p>
                            <div
                                className="mt-6 space-y-2.5"
                                aria-hidden="true"
                            >
                                <div className="h-2.5 animate-pulse rounded-full bg-slate-100" />
                                <div className="mx-auto h-2.5 w-3/4 animate-pulse rounded-full bg-slate-100" />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <Dialog open={folderDialogOpen} onOpenChange={setFolderDialogOpen}>
                <DialogContent className="border-slate-200 bg-white text-slate-950 sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Create a folder</DialogTitle>
                        <DialogDescription className="leading-6 text-slate-600">
                            This folder will be created directly in{' '}
                            {profile?.name ?? 'the selected storage'}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitFolder} className="space-y-4">
                        <label className="grid gap-2 text-sm font-medium text-slate-700">
                            Folder name
                            <input
                                autoFocus
                                className={fieldClass}
                                value={folderForm.data.name}
                                onChange={(event) =>
                                    folderForm.setData(
                                        'name',
                                        event.target.value,
                                    )
                                }
                                placeholder="e.g. Project files"
                                required
                            />
                            <InputError message={folderForm.errors.name} />
                        </label>
                        <DialogFooter>
                            <button
                                type="button"
                                onClick={() => setFolderDialogOpen(false)}
                                className={secondaryButton}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={folderForm.processing}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                            >
                                {folderForm.processing ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <FolderPlus className="size-4" />
                                )}
                                Create folder
                            </button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
                <DialogContent className="border-slate-200 bg-white text-slate-950 sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Upload a file</DialogTitle>
                        <DialogDescription className="leading-6 text-slate-600">
                            The file will be uploaded to the current folder in{' '}
                            {profile?.name ?? 'the selected storage'}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitUpload} className="space-y-4">
                        <label className="grid gap-2 text-sm font-medium text-slate-700">
                            Choose file
                            <input
                                type="file"
                                onChange={(event) =>
                                    uploadForm.setData(
                                        'file',
                                        event.target.files?.[0] ?? null,
                                    )
                                }
                                className={`${fieldClass} h-auto min-h-12 py-2 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700`}
                            />
                            <InputError message={uploadForm.errors.file} />
                        </label>
                        {uploadForm.data.file && (
                            <p className="text-sm text-slate-500">
                                {uploadForm.data.file.name} ·{' '}
                                {formatBytes(uploadForm.data.file.size)}
                            </p>
                        )}
                        <DialogFooter>
                            <button
                                type="button"
                                onClick={() => setUploadDialogOpen(false)}
                                className={secondaryButton}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={
                                    !uploadForm.data.file ||
                                    uploadForm.processing
                                }
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                            >
                                {uploadForm.processing ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <Upload className="size-4" />
                                )}
                                Upload to storage
                            </button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={renameTarget !== null}
                onOpenChange={(open) => !open && setRenameTarget(null)}
            >
                <DialogContent className="border-slate-200 bg-white text-slate-950 sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Rename item</DialogTitle>
                        <DialogDescription className="leading-6 text-slate-600">
                            The item will be renamed directly in the connected
                            storage.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitRename} className="space-y-4">
                        <label className="grid gap-2 text-sm font-medium text-slate-700">
                            New name
                            <input
                                autoFocus
                                className={fieldClass}
                                value={renameForm.data.name}
                                onChange={(event) =>
                                    renameForm.setData(
                                        'name',
                                        event.target.value,
                                    )
                                }
                                required
                            />
                            <InputError
                                message={
                                    renameForm.errors.name ||
                                    renameForm.errors.path
                                }
                            />
                        </label>
                        <DialogFooter>
                            <button
                                type="button"
                                onClick={() => setRenameTarget(null)}
                                className={secondaryButton}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={renameForm.processing}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                            >
                                {renameForm.processing ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <Check className="size-4" />
                                )}
                                Save name
                            </button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog
                open={shareTarget !== null}
                onOpenChange={(open) => !open && setShareTarget(null)}
            >
                <DialogContent className="border-slate-200 bg-white text-slate-950 sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Copy and share this file</DialogTitle>
                        <DialogDescription className="leading-6 text-slate-600">
                            MPVault copies the live file into private local
                            storage before creating a share link.
                        </DialogDescription>
                    </DialogHeader>
                    {shareTarget && (
                        <form onSubmit={submitShare} className="space-y-4">
                            <p className="truncate rounded-md bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800">
                                {shareTarget.name}
                            </p>
                            <label className="grid gap-2 text-sm font-medium text-slate-700">
                                Link expires
                                <select
                                    className={fieldClass}
                                    value={expiryDays}
                                    onChange={(event) =>
                                        setExpiryDays(event.target.value)
                                    }
                                >
                                    <option value="1">In 24 hours</option>
                                    <option value="7">In 7 days</option>
                                    <option value="30">In 30 days</option>
                                    <option value="never">Never</option>
                                </select>
                            </label>
                            <label className="flex items-center gap-2.5 text-sm text-slate-700">
                                <input
                                    type="checkbox"
                                    checked={shareForm.data.allow_download}
                                    onChange={(event) =>
                                        shareForm.setData(
                                            'allow_download',
                                            event.target.checked,
                                        )
                                    }
                                    className="size-4 rounded border-slate-300 accent-indigo-600"
                                />
                                Allow downloads
                            </label>
                            <InputError
                                message={
                                    shareForm.errors.path ||
                                    shareForm.errors.expires_at ||
                                    page.errors?.profile
                                }
                            />
                            <DialogFooter>
                                <button
                                    type="button"
                                    onClick={() => setShareTarget(null)}
                                    className={secondaryButton}
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={shareForm.processing}
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                                >
                                    {shareForm.processing ? (
                                        <LoaderCircle className="size-4 animate-spin" />
                                    ) : (
                                        <Share2 className="size-4" />
                                    )}
                                    Create share link
                                </button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            <ConfirmActionDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => !open && setDeleteTarget(null)}
                title={
                    deleteTarget?.type === 'directory'
                        ? 'Delete folder?'
                        : 'Delete file?'
                }
                description={
                    deleteTarget?.type === 'directory'
                        ? `Delete “${deleteTarget.name}” and the objects inside it from the connected provider? This cannot be undone.`
                        : deleteTarget?.is_managed
                          ? `Delete “${deleteTarget.name}” from storage? Any share links for this local copy will stop working.`
                          : `Delete “${deleteTarget?.name ?? 'this file'}” from the connected provider? This cannot be undone.`
                }
                confirmLabel="Delete"
                pending={deleteProcessing}
                onConfirm={deleteEntry}
            />
        </>
    );
}
