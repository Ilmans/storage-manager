import {
    type DragEvent as ReactDragEvent,
    type FormEvent,
    useRef,
    useState,
} from 'react';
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
    LoaderCircle,
    MoreHorizontal,
    Pencil,
    Plus,
    Search,
    Share2,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import ConfirmActionDialog from '@/components/confirm-action-dialog';
import InputError from '@/components/input-error';
import WorkspaceButton from '@/components/workspace-button';
import WorkspaceLayout from '@/components/workspace-layout';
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

type UploadProgress = {
    currentName: string;
    completed: number;
    total: number;
    percentage: number;
};

type UploadDestination = {
    profileId: number;
    profileName: string;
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
    const shareUrl = flash?.shareUrl;
    const [search, setSearch] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('Loading storage…');
    const [folderDialogOpen, setFolderDialogOpen] = useState(false);
    const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
    const [uploadSelection, setUploadSelection] = useState<globalThis.File[]>(
        [],
    );
    const [isDropActive, setIsDropActive] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<UploadProgress | null>(
        null,
    );
    const [uploadFeedback, setUploadFeedback] = useState<{
        kind: 'success' | 'error';
        message: string;
    } | null>(null);
    const [uploadIssues, setUploadIssues] = useState<string[]>([]);
    const [renameTarget, setRenameTarget] = useState<StorageEntry | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StorageEntry | null>(null);
    const [shareTarget, setShareTarget] = useState<StorageEntry | null>(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [expiryDays, setExpiryDays] = useState('7');

    const folderForm = useForm({ name: '' });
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
    const uploadQueue = useRef<globalThis.File[]>([]);
    const uploadDestination = useRef<UploadDestination | null>(null);
    const uploadTotal = useRef(0);
    const uploadSucceeded = useRef(0);
    const uploadFailures = useRef<string[]>([]);
    const uploadRunning = useRef(false);
    const closeUploadDialogOnFinish = useRef(false);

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

        if (uploadRunning.current) {
            setUploadFeedback({
                kind: 'error',
                message:
                    'Wait for the current uploads to finish before changing folders.',
            });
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
                },
                onFinish: () => setIsLoading(false),
            },
        );
    }

    function switchProfile(nextProfile: Profile) {
        if (!nextProfile.is_active || nextProfile.id === profile?.id) {
            return;
        }

        if (uploadRunning.current) {
            setUploadFeedback({
                kind: 'error',
                message:
                    'Wait for the current uploads to finish before changing locations.',
            });
            return;
        }

        setLoadingMessage(`Opening ${nextProfile.name}…`);
        setIsLoading(true);
        setSearch('');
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

    function finishUploadQueue() {
        const destination = uploadDestination.current;
        const failures = uploadFailures.current;
        const succeeded = uploadSucceeded.current;

        uploadRunning.current = false;
        uploadDestination.current = null;
        setUploadProgress(null);
        setUploadSelection([]);
        setUploadIssues(failures);

        if (closeUploadDialogOnFinish.current) {
            setUploadDialogOpen(false);
        }
        closeUploadDialogOnFinish.current = false;

        if (failures.length > 0) {
            setUploadFeedback({
                kind: 'error',
                message: `${succeeded} of ${uploadTotal.current} files uploaded; ${failures.length} failed.`,
            });
            return;
        }

        setUploadFeedback({
            kind: 'success',
            message: `Uploaded ${succeeded} file${succeeded === 1 ? '' : 's'} to ${destination?.profileName ?? 'storage'}.`,
        });
    }

    function sendNextUpload() {
        const file = uploadQueue.current.shift();
        const destination = uploadDestination.current;

        if (!file || !destination) {
            finishUploadQueue();
            return;
        }

        setUploadProgress({
            currentName: file.name,
            completed: uploadSucceeded.current + uploadFailures.current.length,
            total: uploadTotal.current,
            percentage: 0,
        });

        let succeeded = false;
        let failed = false;
        router.post(
            `/storage/${destination.profileId}/objects/upload`,
            { file, path: destination.path },
            {
                forceFormData: true,
                preserveScroll: true,
                onProgress: (progress) =>
                    setUploadProgress((current) =>
                        current
                            ? {
                                  ...current,
                                  percentage: progress?.percentage ?? 0,
                              }
                            : current,
                    ),
                onSuccess: () => {
                    succeeded = true;
                    uploadSucceeded.current += 1;
                },
                onError: (errors) => {
                    failed = true;
                    const message =
                        errors.file ??
                        Object.values(errors)[0] ??
                        'The storage provider rejected this upload.';
                    uploadFailures.current.push(`${file.name}: ${message}`);
                },
                onFinish: () => {
                    if (!succeeded && !failed) {
                        uploadFailures.current.push(
                            `${file.name}: Upload did not complete. Check the storage location and try again.`,
                        );
                    }

                    if (uploadQueue.current.length > 0) {
                        sendNextUpload();
                        return;
                    }

                    finishUploadQueue();
                },
            },
        );
    }

    function queueUploads(files: globalThis.File[], closeDialog: boolean) {
        if (!profile || files.length === 0) {
            return;
        }

        if (uploadRunning.current) {
            setUploadFeedback({
                kind: 'error',
                message:
                    'Wait for the current uploads to finish before starting another batch.',
            });
            return;
        }

        uploadRunning.current = true;
        uploadQueue.current = [...files];
        uploadDestination.current = {
            profileId: profile.id,
            profileName: profile.name,
            path,
        };
        uploadTotal.current = files.length;
        uploadSucceeded.current = 0;
        uploadFailures.current = [];
        closeUploadDialogOnFinish.current = closeDialog;
        setUploadFeedback(null);
        setUploadIssues([]);
        sendNextUpload();
    }

    function submitUpload(event: FormEvent) {
        event.preventDefault();
        queueUploads(uploadSelection, true);
    }

    function openUploadDialog() {
        setUploadSelection([]);
        setUploadFeedback(null);
        setUploadIssues([]);
        setUploadDialogOpen(true);
    }

    function addSelectedFiles(files: FileList | globalThis.File[]) {
        const incoming = Array.from(files);
        if (incoming.length === 0) {
            return;
        }

        setUploadSelection((selected) => [...selected, ...incoming]);
        setUploadFeedback(null);
        setUploadIssues([]);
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

    function isFileDrag(event: ReactDragEvent<HTMLElement>) {
        return event.dataTransfer.types.includes('Files');
    }

    function handleWorkspaceDrop(event: ReactDragEvent<HTMLDivElement>) {
        if (!isFileDrag(event)) {
            return;
        }

        event.preventDefault();
        setIsDropActive(false);
        queueUploads(Array.from(event.dataTransfer.files), false);
    }

    function handleWorkspaceDragLeave(event: ReactDragEvent<HTMLDivElement>) {
        const { currentTarget, relatedTarget } = event;
        if (
            relatedTarget instanceof Node &&
            currentTarget.contains(relatedTarget)
        ) {
            return;
        }

        setIsDropActive(false);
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
        page.errors?.profile || page.errors?.path || page.errors?.name;

    const currentFolderName =
        breadcrumbs.length > 0
            ? breadcrumbs[breadcrumbs.length - 1].name
            : null;

    return (
        <>
            <Head title="Files" />
            <WorkspaceLayout
                activeSection="files"
                profiles={profiles}
                activeProfileId={profile?.id}
                pageTitle={profile?.name ?? 'My files'}
                onProfileSelect={switchProfile}
            >
                <div
                    className="relative min-h-[calc(100svh-5rem)] pt-7 sm:pt-9"
                    onDragEnter={(event) => {
                        if (profile && isFileDrag(event)) {
                            event.preventDefault();
                            setIsDropActive(true);
                        }
                    }}
                    onDragOver={(event) => {
                        if (profile && isFileDrag(event)) {
                            event.preventDefault();
                            event.dataTransfer.dropEffect = 'copy';
                        }
                    }}
                    onDragLeave={handleWorkspaceDragLeave}
                    onDrop={handleWorkspaceDrop}
                >
                    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-3">
                                {profile && path && currentFolderName ? (
                                    <nav
                                        aria-label="Breadcrumb"
                                        className="min-w-0"
                                    >
                                        <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                                            <li className="min-w-0">
                                                <Link
                                                    href={`/files?profile=${profile.id}`}
                                                    className="block max-w-40 truncate text-sm font-medium text-slate-500 transition hover:text-indigo-800"
                                                >
                                                    {profile.name}
                                                </Link>
                                            </li>
                                            {breadcrumbs.map((item, index) => (
                                                <li
                                                    key={item.path}
                                                    aria-current={
                                                        index ===
                                                        breadcrumbs.length - 1
                                                            ? 'page'
                                                            : undefined
                                                    }
                                                    className="flex min-w-0 items-center gap-2"
                                                >
                                                    <ChevronRight className="size-4 shrink-0 text-slate-400" />
                                                    {index ===
                                                    breadcrumbs.length - 1 ? (
                                                        <h1 className="max-w-[min(70vw,32rem)] truncate text-[27px] font-semibold tracking-[-0.035em] text-slate-950 sm:text-[30px]">
                                                            {item.name}
                                                        </h1>
                                                    ) : (
                                                        <Link
                                                            href={`/files?profile=${profile.id}&path=${encodeURIComponent(item.path)}`}
                                                            className="block max-w-40 truncate text-sm font-medium text-slate-500 transition hover:text-indigo-800"
                                                        >
                                                            {item.name}
                                                        </Link>
                                                    )}
                                                </li>
                                            ))}
                                        </ol>
                                    </nav>
                                ) : (
                                    <h1 className="truncate text-[27px] font-semibold tracking-[-0.035em] text-slate-950 sm:text-[30px]">
                                        {profile?.name ?? 'Your files'}
                                    </h1>
                                )}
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
                                    {folderCount === 1 ? '' : 's'} · {fileCount}{' '}
                                    file
                                    {fileCount === 1 ? '' : 's'} ·{' '}
                                    {formatBytes(usedBytes)} in this location
                                </p>
                            ) : (
                                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                                    Connect a local or S3-compatible location to
                                    browse its live files.
                                </p>
                            )}
                        </div>

                        {profile && (
                            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                                <WorkspaceButton
                                    tone="secondary"
                                    size="lg"
                                    type="button"
                                    onClick={() => setFolderDialogOpen(true)}
                                >
                                    <FolderPlus className="size-4" />
                                    New folder
                                </WorkspaceButton>
                                <WorkspaceButton
                                    tone="primary"
                                    size="lg"
                                    type="button"
                                    onClick={openUploadDialog}
                                    disabled={uploadProgress !== null}
                                >
                                    <Upload className="size-4" />
                                    Upload
                                </WorkspaceButton>
                            </div>
                        )}
                    </div>

                    {uploadProgress && (
                        <div
                            role="status"
                            aria-live="polite"
                            className="mt-5 flex items-center gap-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3"
                        >
                            <LoaderCircle className="size-4 shrink-0 animate-spin text-indigo-700" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-indigo-950">
                                    Uploading {uploadProgress.currentName} ·{' '}
                                    {uploadProgress.completed + 1} of{' '}
                                    {uploadProgress.total}
                                </p>
                                <div
                                    role="progressbar"
                                    aria-label={`Uploading ${uploadProgress.currentName}`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={uploadProgress.percentage}
                                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-indigo-100"
                                >
                                    <div
                                        className="h-full rounded-full bg-indigo-700 transition-[width] duration-150"
                                        style={{
                                            width: `${uploadProgress.percentage}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {uploadFeedback && (
                        <div
                            role={
                                uploadFeedback.kind === 'error'
                                    ? 'alert'
                                    : 'status'
                            }
                            className={`mt-5 rounded-lg border px-4 py-3 text-sm ${
                                uploadFeedback.kind === 'error'
                                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                            }`}
                        >
                            <p className="font-medium">
                                {uploadFeedback.message}
                            </p>
                            {uploadIssues.length > 0 && (
                                <ul className="mt-2 list-inside list-disc space-y-1">
                                    {uploadIssues.slice(0, 3).map((issue) => (
                                        <li key={issue}>{issue}</li>
                                    ))}
                                    {uploadIssues.length > 3 && (
                                        <li>
                                            And {uploadIssues.length - 3} more
                                            upload errors.
                                        </li>
                                    )}
                                </ul>
                            )}
                        </div>
                    )}

                    {shareUrl && (
                        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-950">
                            <Check className="size-4 shrink-0 text-indigo-700" />
                            <span className="font-semibold">
                                Local share copy created.
                            </span>
                            <a
                                href={shareUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="min-w-0 break-all underline decoration-indigo-300 underline-offset-4"
                            >
                                {shareUrl}
                            </a>
                        </div>
                    )}
                    {flash?.status && !flash.shareUrl && !uploadFeedback && (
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
                            <div className="mt-7 flex flex-wrap items-center justify-end gap-4 border-b border-slate-200 pb-4">
                                <label className="relative w-full sm:w-64">
                                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="search"
                                        value={search}
                                        onChange={(event) =>
                                            setSearch(event.target.value)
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
                                        {filteredFolders.map((entry) => (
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
                                                onDelete={setDeleteTarget}
                                                onShare={openShare}
                                            />
                                        ))}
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
                                                onDelete={setDeleteTarget}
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
                                        directly to this storage location.
                                    </p>
                                    <div className="mt-5 flex justify-center gap-2">
                                        <WorkspaceButton
                                            tone="secondary"
                                            size="lg"
                                            type="button"
                                            onClick={() =>
                                                setFolderDialogOpen(true)
                                            }
                                        >
                                            <FolderPlus className="size-4" />
                                            New folder
                                        </WorkspaceButton>
                                        <WorkspaceButton
                                            tone="primary"
                                            size="lg"
                                            type="button"
                                            onClick={openUploadDialog}
                                            disabled={uploadProgress !== null}
                                        >
                                            <Upload className="size-4" />
                                            Upload
                                        </WorkspaceButton>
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
                                MPVault reads and manages files directly in your
                                selected provider. Your ordinary files and
                                folders are not copied into the database.
                            </p>
                            <WorkspaceButton
                                asChild
                                tone="primary"
                                size="lg"
                                className="mt-6"
                            >
                                <Link href="/storage">
                                    <Plus className="size-4" />
                                    Connect storage
                                </Link>
                            </WorkspaceButton>
                        </section>
                    )}

                    {isDropActive && profile && (
                        <div
                            role="status"
                            aria-live="polite"
                            className="absolute inset-0 z-40 grid place-items-center rounded-xl border-2 border-dashed border-indigo-500 bg-white/95 p-6"
                        >
                            <div className="text-center">
                                <span className="mx-auto grid size-12 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                                    <Upload className="size-6" />
                                </span>
                                <p className="mt-3 text-base font-semibold text-slate-950">
                                    {uploadProgress
                                        ? 'Wait for the current upload to finish'
                                        : `Drop files to upload to ${path || profile.name}`}
                                </p>
                                <p className="mt-1 text-sm text-slate-600">
                                    Files are added directly to this storage
                                    location.
                                </p>
                            </div>
                        </div>
                    )}
                </div>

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
            </WorkspaceLayout>

            <Dialog
                open={uploadDialogOpen}
                onOpenChange={(open) => {
                    if (uploadProgress !== null) {
                        return;
                    }

                    setUploadDialogOpen(open);
                    if (!open) {
                        setUploadSelection([]);
                    }
                }}
            >
                <DialogContent className="border-slate-200 bg-white text-slate-950 sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Upload files</DialogTitle>
                        <DialogDescription className="leading-6 text-slate-600">
                            Files are uploaded to the current folder in{' '}
                            {profile?.name ?? 'the selected storage'}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitUpload} className="space-y-4">
                        {uploadProgress && (
                            <div
                                role="status"
                                aria-live="polite"
                                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2.5"
                            >
                                <p className="truncate text-sm font-medium text-indigo-950">
                                    Uploading {uploadProgress.currentName} ·{' '}
                                    {uploadProgress.completed + 1} of{' '}
                                    {uploadProgress.total}
                                </p>
                                <div
                                    role="progressbar"
                                    aria-label={`Uploading ${uploadProgress.currentName}`}
                                    aria-valuemin={0}
                                    aria-valuemax={100}
                                    aria-valuenow={uploadProgress.percentage}
                                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-indigo-100"
                                >
                                    <div
                                        className="h-full rounded-full bg-indigo-700 transition-[width] duration-150"
                                        style={{
                                            width: `${uploadProgress.percentage}%`,
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                        <div
                            onDragOver={(event) => {
                                event.preventDefault();
                                event.dataTransfer.dropEffect = 'copy';
                            }}
                            onDrop={(event) => {
                                event.preventDefault();
                                addSelectedFiles(event.dataTransfer.files);
                            }}
                            className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-7 text-center transition-colors focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/20"
                        >
                            <span className="mx-auto grid size-10 place-items-center rounded-lg bg-white text-slate-600 shadow-sm ring-1 ring-slate-200">
                                <Upload className="size-5" />
                            </span>
                            <label
                                htmlFor="upload-files"
                                className="mt-3 block cursor-pointer text-sm font-medium text-slate-800"
                            >
                                Drop files here or{' '}
                                <span className="text-indigo-700 underline decoration-indigo-300 underline-offset-4">
                                    browse
                                </span>
                            </label>
                            <input
                                id="upload-files"
                                type="file"
                                multiple
                                disabled={uploadProgress !== null}
                                onChange={(event) => {
                                    const selected = Array.from(
                                        event.currentTarget.files ?? [],
                                    );
                                    if (selected.length > 0) {
                                        setUploadSelection(selected);
                                        setUploadFeedback(null);
                                        setUploadIssues([]);
                                    }
                                    event.currentTarget.value = '';
                                }}
                                className="sr-only"
                            />
                            <p className="mt-1 text-xs text-slate-500">
                                Up to 500 MB per file
                            </p>
                        </div>
                        {uploadSelection.length > 0 && (
                            <ul className="max-h-40 space-y-1.5 overflow-y-auto">
                                {uploadSelection.map((file, index) => (
                                    <li
                                        key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                                        className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 px-3 py-2"
                                    >
                                        <File className="size-4 shrink-0 text-slate-500" />
                                        <span className="min-w-0 flex-1 truncate text-sm text-slate-700">
                                            {file.name}
                                        </span>
                                        <span className="shrink-0 text-xs text-slate-500">
                                            {formatBytes(file.size)}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={uploadProgress !== null}
                                            onClick={() =>
                                                setUploadSelection((selected) =>
                                                    selected.filter(
                                                        (_, itemIndex) =>
                                                            itemIndex !== index,
                                                    ),
                                                )
                                            }
                                            aria-label={`Remove ${file.name}`}
                                            className="grid size-7 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:outline-none disabled:opacity-50"
                                        >
                                            <X className="size-4" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <DialogFooter>
                            <WorkspaceButton
                                tone="secondary"
                                size="default"
                                type="button"
                                disabled={uploadProgress !== null}
                                onClick={() => {
                                    setUploadDialogOpen(false);
                                    setUploadSelection([]);
                                }}
                            >
                                Cancel
                            </WorkspaceButton>
                            <WorkspaceButton
                                tone="primary"
                                size="default"
                                type="submit"
                                disabled={
                                    uploadSelection.length === 0 ||
                                    uploadProgress !== null
                                }
                            >
                                {uploadProgress ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <Upload className="size-4" />
                                )}
                                Upload {uploadSelection.length || ''}{' '}
                                {uploadSelection.length === 1
                                    ? 'file'
                                    : 'files'}
                            </WorkspaceButton>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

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
                            <WorkspaceButton
                                tone="secondary"
                                size="default"
                                type="button"
                                onClick={() => setFolderDialogOpen(false)}
                            >
                                Cancel
                            </WorkspaceButton>
                            <WorkspaceButton
                                tone="primary"
                                size="default"
                                type="submit"
                                disabled={folderForm.processing}
                            >
                                {folderForm.processing ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <FolderPlus className="size-4" />
                                )}
                                Create folder
                            </WorkspaceButton>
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
                            <WorkspaceButton
                                tone="secondary"
                                size="default"
                                type="button"
                                onClick={() => setRenameTarget(null)}
                            >
                                Cancel
                            </WorkspaceButton>
                            <WorkspaceButton
                                tone="primary"
                                size="default"
                                type="submit"
                                disabled={renameForm.processing}
                            >
                                {renameForm.processing ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <Check className="size-4" />
                                )}
                                Save name
                            </WorkspaceButton>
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
                                <WorkspaceButton
                                    tone="secondary"
                                    size="default"
                                    type="button"
                                    onClick={() => setShareTarget(null)}
                                >
                                    Cancel
                                </WorkspaceButton>
                                <WorkspaceButton
                                    tone="primary"
                                    size="default"
                                    type="submit"
                                    disabled={shareForm.processing}
                                >
                                    {shareForm.processing ? (
                                        <LoaderCircle className="size-4 animate-spin" />
                                    ) : (
                                        <Share2 className="size-4" />
                                    )}
                                    Create share link
                                </WorkspaceButton>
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
