import { type FormEvent, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    Cloud,
    HardDrive,
    Plus,
    ShieldCheck,
    Trash2,
    Wifi,
    FolderOpen,
    X,
} from 'lucide-react';
import ConfirmActionDialog from '@/components/confirm-action-dialog';
import InputError from '@/components/input-error';
import WorkspaceButton from '@/components/workspace-button';
import WorkspaceLayout from '@/components/workspace-layout';

type Profile = {
    id: number;
    name: string;
    driver: 'local' | 's3';
    bucket: string | null;
    region: string | null;
    endpoint: string | null;
    prefix: string | null;
    path_style: boolean;
    is_default: boolean;
    is_active: boolean;
};

type Props = {
    profiles: Profile[];
    flash?: { status?: string | null };
};

type StorageData = {
    name: string;
    driver: 'local' | 's3';
    bucket: string;
    region: string;
    endpoint: string;
    access_key: string;
    secret_key: string;
    prefix: string;
    path_style: boolean;
};

const inputClass =
    'h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15';

function ProfileForm({ onCancel }: { onCancel: () => void }) {
    const [driver, setDriver] = useState<'local' | 's3'>('local');
    const globalErrors = usePage<{ errors?: Record<string, string> }>().props
        .errors;
    const form = useForm<StorageData>({
        name: '',
        driver: 'local',
        bucket: '',
        region: 'us-east-1',
        endpoint: '',
        access_key: '',
        secret_key: '',
        prefix: '',
        path_style: false,
    });

    function selectDriver(value: 'local' | 's3') {
        setDriver(value);
        form.setData('driver', value);
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/storage', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                onCancel();
            },
        });
    }

    return (
        <form
            id="new-storage-location-form"
            onSubmit={submit}
            className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-5"
        >
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                        Add a storage location
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                        Connection details stay in MPVault; files and folders
                        remain in their provider.
                    </p>
                </div>
                <div className="flex rounded-lg border border-slate-200 bg-white p-1">
                    <button
                        type="button"
                        onClick={() => selectDriver('local')}
                        aria-pressed={driver === 'local'}
                        className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition ${driver === 'local' ? 'bg-indigo-50 text-indigo-950' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <HardDrive className="size-3.5" /> Local
                    </button>
                    <button
                        type="button"
                        onClick={() => selectDriver('s3')}
                        aria-pressed={driver === 's3'}
                        className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition ${driver === 's3' ? 'bg-indigo-50 text-indigo-950' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
                    >
                        <Cloud className="size-3.5" /> S3-compatible
                    </button>
                </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                    Location name
                    <input
                        className={inputClass}
                        value={form.data.name}
                        onChange={(event) =>
                            form.setData('name', event.target.value)
                        }
                        placeholder="e.g. Work archive"
                        required
                    />
                    <InputError message={form.errors.name} />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                    Prefix{' '}
                    <span className="font-normal text-slate-500">
                        (optional)
                    </span>
                    <input
                        className={inputClass}
                        value={form.data.prefix}
                        onChange={(event) =>
                            form.setData('prefix', event.target.value)
                        }
                        placeholder="mpvault/"
                    />
                    <InputError message={form.errors.prefix} />
                </label>
            </div>

            {driver === 'local' ? (
                <div className="mt-4 flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-indigo-700" />
                    <p className="text-sm leading-6 text-slate-600">
                        Files are kept under MPVault’s private application
                        storage directory. The physical path is managed by the
                        application.
                    </p>
                </div>
            ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                        Bucket
                        <input
                            className={inputClass}
                            value={form.data.bucket}
                            onChange={(event) =>
                                form.setData('bucket', event.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.bucket} />
                    </label>
                    <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                        Region
                        <input
                            className={inputClass}
                            value={form.data.region}
                            onChange={(event) =>
                                form.setData('region', event.target.value)
                            }
                        />
                        <InputError message={form.errors.region} />
                    </label>
                    <label className="grid gap-1.5 text-xs font-semibold text-slate-700 sm:col-span-2">
                        Endpoint{' '}
                        <span className="font-normal text-slate-500">
                            (leave blank for AWS S3)
                        </span>
                        <input
                            className={inputClass}
                            type="url"
                            value={form.data.endpoint}
                            onChange={(event) =>
                                form.setData('endpoint', event.target.value)
                            }
                            placeholder="https://storage.example.com"
                        />
                        <InputError message={form.errors.endpoint} />
                    </label>
                    <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                        Access key
                        <input
                            className={inputClass}
                            autoComplete="off"
                            value={form.data.access_key}
                            onChange={(event) =>
                                form.setData('access_key', event.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.access_key} />
                    </label>
                    <label className="grid gap-1.5 text-xs font-semibold text-slate-700">
                        Secret key
                        <input
                            className={inputClass}
                            type="password"
                            autoComplete="new-password"
                            value={form.data.secret_key}
                            onChange={(event) =>
                                form.setData('secret_key', event.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.secret_key} />
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
                        <input
                            type="checkbox"
                            checked={form.data.path_style}
                            onChange={(event) =>
                                form.setData('path_style', event.target.checked)
                            }
                            className="size-4 rounded border-slate-300 accent-indigo-600"
                        />
                        Use path-style requests
                    </label>
                </div>
            )}

            <InputError className="mt-3" message={globalErrors?.profile} />
            <div className="mt-5 flex flex-wrap justify-end gap-2">
                <WorkspaceButton
                    tone="quiet"
                    size="default"
                    type="button"
                    onClick={onCancel}
                >
                    Cancel
                </WorkspaceButton>
                <WorkspaceButton
                    tone="primary"
                    size="default"
                    type="submit"
                    disabled={form.processing}
                >
                    {form.processing ? 'Adding location…' : 'Add location'}
                </WorkspaceButton>
            </div>
        </form>
    );
}

export default function StorageIndex({ profiles, flash }: Props) {
    const [adding, setAdding] = useState(false);
    const [profileToDelete, setProfileToDelete] = useState<Profile | null>(
        null,
    );
    const [deleting, setDeleting] = useState(false);
    const globalErrors = usePage<{ errors?: Record<string, string> }>().props
        .errors;

    function removeProfile(profile: Profile) {
        setProfileToDelete(profile);
    }

    function confirmRemoveProfile() {
        if (!profileToDelete) {
            return;
        }

        setDeleting(true);
        router.delete(`/storage/${profileToDelete.id}`, {
            preserveScroll: true,
            onSuccess: () => setProfileToDelete(null),
            onFinish: () => setDeleting(false),
        });
    }

    return (
        <>
            <Head title="Storage locations" />
            <WorkspaceLayout
                activeSection="storage"
                profiles={profiles}
                pageTitle="Storage locations"
            >
                <div className="pt-8 sm:pt-9">
                    <div className="flex flex-wrap items-start justify-between gap-5">
                        <div>
                            <h1 className="text-[27px] font-semibold tracking-[-0.035em] text-slate-950 sm:text-[30px]">
                                Storage locations
                            </h1>
                            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">
                                Connect private local storage or any
                                S3-compatible provider. Choose where each new
                                upload belongs.
                            </p>
                        </div>
                        <WorkspaceButton
                            tone="primary"
                            size="lg"
                            type="button"
                            onClick={() => setAdding((value) => !value)}
                            aria-expanded={adding}
                            aria-controls="new-storage-location-form"
                        >
                            {adding ? (
                                <X className="size-4" />
                            ) : (
                                <Plus className="size-4" />
                            )}
                            {adding ? 'Close form' : 'Add location'}
                        </WorkspaceButton>
                    </div>

                    {flash?.status && (
                        <p className="mt-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
                            <Check className="size-4" /> {flash.status}
                        </p>
                    )}
                    {globalErrors?.profile && (
                        <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
                            {globalErrors.profile}
                        </p>
                    )}

                    {adding && (
                        <ProfileForm onCancel={() => setAdding(false)} />
                    )}

                    <section className="mt-7 overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">
                                    Connected locations
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {profiles.length} location
                                    {profiles.length === 1 ? '' : 's'} connected
                                </p>
                            </div>
                            <HardDrive className="size-4 text-slate-400" />
                        </div>

                        {profiles.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                                {profiles.map((profile) => (
                                    <article
                                        key={profile.id}
                                        className="flex flex-wrap items-center gap-4 px-5 py-5 sm:px-6"
                                    >
                                        <span
                                            className={`grid size-11 shrink-0 place-items-center rounded-xl ${profile.driver === 'local' ? 'bg-slate-100 text-slate-700' : 'bg-sky-50 text-sky-800'}`}
                                        >
                                            {profile.driver === 'local' ? (
                                                <HardDrive className="size-5" />
                                            ) : (
                                                <Cloud className="size-5" />
                                            )}
                                        </span>
                                        <div className="min-w-44 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-sm font-semibold text-slate-900">
                                                    {profile.name}
                                                </h3>
                                                {profile.is_default && (
                                                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
                                                        Default
                                                    </span>
                                                )}
                                                {!profile.is_active && (
                                                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800">
                                                        Disabled
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {profile.driver === 'local'
                                                    ? 'Private local storage'
                                                    : `${profile.bucket} · ${profile.region || 'us-east-1'}`}
                                                {profile.endpoint
                                                    ? ` · ${profile.endpoint}`
                                                    : ''}
                                            </p>
                                            {profile.prefix && (
                                                <p className="mt-1 truncate text-xs text-slate-400">
                                                    Prefix: {profile.prefix}
                                                </p>
                                            )}
                                        </div>
                                        <div className="min-w-32 text-sm text-slate-700">
                                            <p className="font-medium">
                                                {profile.is_active
                                                    ? 'Live provider'
                                                    : 'Disabled'}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                Read directly from provider
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {profile.is_active && (
                                                <WorkspaceButton
                                                    asChild
                                                    tone="quiet"
                                                    size="sm"
                                                >
                                                    <Link
                                                        href={`/storage/${profile.id}/browse`}
                                                    >
                                                        <FolderOpen className="size-3.5" />{' '}
                                                        Browse
                                                    </Link>
                                                </WorkspaceButton>
                                            )}
                                            <WorkspaceButton
                                                tone="secondary"
                                                size="sm"
                                                type="button"
                                                onClick={() =>
                                                    router.post(
                                                        `/storage/${profile.id}/test`,
                                                        {},
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    )
                                                }
                                            >
                                                <Wifi className="size-3.5" />{' '}
                                                Test
                                            </WorkspaceButton>
                                            {!profile.is_default && (
                                                <WorkspaceButton
                                                    tone="secondary"
                                                    size="sm"
                                                    type="button"
                                                    onClick={() =>
                                                        router.post(
                                                            `/storage/${profile.id}/default`,
                                                            {},
                                                            {
                                                                preserveScroll: true,
                                                            },
                                                        )
                                                    }
                                                >
                                                    Make default
                                                </WorkspaceButton>
                                            )}
                                            <WorkspaceButton
                                                tone="quiet"
                                                size="icon"
                                                type="button"
                                                onClick={() =>
                                                    removeProfile(profile)
                                                }
                                                className="size-9 p-0 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                                                aria-label={`Delete ${profile.name}`}
                                            >
                                                <Trash2 className="size-4" />
                                            </WorkspaceButton>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        ) : (
                            <div className="px-6 py-14 text-center">
                                <span className="mx-auto grid size-12 place-items-center rounded-xl bg-slate-100 text-slate-500">
                                    <HardDrive className="size-5" />
                                </span>
                                <h3 className="mt-4 text-sm font-semibold text-slate-900">
                                    No storage connected
                                </h3>
                                <p className="mt-1 text-sm text-slate-500">
                                    Add a local or S3-compatible profile to
                                    start uploading.
                                </p>
                            </div>
                        )}
                    </section>

                    <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500">
                        <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
                        S3 secret keys are encrypted using the application key.
                        Changing that key without rotating stored secrets will
                        make those credentials unreadable.
                    </p>
                </div>
            </WorkspaceLayout>
            <ConfirmActionDialog
                open={profileToDelete !== null}
                onOpenChange={(open) => !open && setProfileToDelete(null)}
                title="Disconnect storage profile?"
                description={`This removes “${profileToDelete?.name ?? 'this profile'}” from MPVault. It will not delete files or folders from the connected provider.`}
                confirmLabel="Disconnect"
                pending={deleting}
                onConfirm={confirmRemoveProfile}
            />
        </>
    );
}
