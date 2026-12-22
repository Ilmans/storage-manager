import { FormEvent, useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { ArrowRight, Cloud, HardDrive, LockKeyhole, ShieldCheck } from 'lucide-react';
import InputError from '@/components/input-error';

type SetupData = {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    storage_name: string;
    storage_driver: 'local' | 's3';
    bucket: string;
    region: string;
    endpoint: string;
    access_key: string;
    secret_key: string;
    prefix: string;
    path_style: boolean;
};

const inputClass =
    'h-11 w-full rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-emerald-700 focus:ring-4 focus:ring-emerald-700/10';

export default function Setup() {
    const globalErrors = usePage<{ errors?: Record<string, string> }>().props.errors;
    const [storageDriver, setStorageDriver] = useState<'local' | 's3'>('local');
    const form = useForm<SetupData>({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        storage_name: 'Personal vault',
        storage_driver: 'local',
        bucket: '',
        region: 'us-east-1',
        endpoint: '',
        access_key: '',
        secret_key: '',
        prefix: '',
        path_style: false,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        form.post('/setup', {
            onSuccess: () => form.reset('password', 'password_confirmation', 'secret_key'),
        });
    }

    function chooseDriver(driver: 'local' | 's3') {
        setStorageDriver(driver);
        form.setData('storage_driver', driver);
    }

    return (
        <>
            <Head title="Set up MPVault" />
            <main className="min-h-svh bg-[#f4f6f5] px-5 py-8 sm:px-8 lg:flex lg:items-center lg:justify-center">
                <div className="mx-auto grid w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_70px_-40px_rgba(15,23,42,0.35)] lg:grid-cols-[0.85fr_1.15fr]">
                    <section className="flex flex-col justify-between bg-slate-950 px-7 py-8 text-white sm:px-10 sm:py-10 lg:min-h-[740px]">
                        <div>
                            <div className="flex items-center gap-3">
                                <span className="grid size-10 place-items-center rounded-xl bg-emerald-600">
                                    <HardDrive className="size-5" strokeWidth={2.1} />
                                </span>
                                <span className="text-lg font-semibold tracking-tight">MPVault</span>
                            </div>
                            <div className="mt-20 max-w-md">
                                <p className="text-sm font-medium text-emerald-300">Your private file space</p>
                                <h1 className="mt-3 text-4xl font-semibold tracking-[-0.035em] sm:text-[2.75rem]">
                                    A calmer place for your files.
                                </h1>
                                <p className="mt-5 max-w-sm text-[15px] leading-7 text-slate-300">
                                    Set up your personal vault once. Keep files on this server or connect an S3-compatible provider.
                                </p>
                            </div>
                        </div>
                        <div className="mt-16 grid gap-4 border-t border-white/10 pt-6 text-sm text-slate-300 sm:grid-cols-2">
                            <div className="flex gap-3">
                                <LockKeyhole className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                                <span>Private storage by default</span>
                            </div>
                            <div className="flex gap-3">
                                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-300" />
                                <span>One owner account, no public sign-up</span>
                            </div>
                        </div>
                    </section>

                    <section className="px-6 py-8 sm:px-10 sm:py-10">
                        <div className="max-w-xl">
                            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">Create your vault</h2>
                            <p className="mt-2 text-sm leading-6 text-slate-600">
                                This first account owns the installation. Use a strong, unique password.
                            </p>

                            <form className="mt-7 space-y-5" onSubmit={submit}>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                        Your name
                                        <input className={inputClass} autoComplete="name" value={form.data.name} onChange={(event) => form.setData('name', event.target.value)} required />
                                        <InputError message={form.errors.name} />
                                    </label>
                                    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                        Email address
                                        <input className={inputClass} type="email" autoComplete="email" value={form.data.email} onChange={(event) => form.setData('email', event.target.value)} required />
                                        <InputError message={form.errors.email} />
                                    </label>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                        Password
                                        <input className={inputClass} type="password" autoComplete="new-password" value={form.data.password} onChange={(event) => form.setData('password', event.target.value)} required />
                                        <InputError message={form.errors.password} />
                                    </label>
                                    <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                        Confirm password
                                        <input className={inputClass} type="password" autoComplete="new-password" value={form.data.password_confirmation} onChange={(event) => form.setData('password_confirmation', event.target.value)} required />
                                        <InputError message={form.errors.password_confirmation} />
                                    </label>
                                </div>

                                <div className="border-t border-slate-200 pt-5">
                                    <div className="flex flex-wrap items-end justify-between gap-3">
                                        <div>
                                            <h3 className="text-sm font-semibold text-slate-900">Choose your first storage</h3>
                                            <p className="mt-1 text-xs text-slate-500">You can connect more profiles later.</p>
                                        </div>
                                        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                                            <button type="button" onClick={() => chooseDriver('local')} className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition ${storageDriver === 'local' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                                                <HardDrive className="size-3.5" /> Local
                                            </button>
                                            <button type="button" onClick={() => chooseDriver('s3')} className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold transition ${storageDriver === 's3' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                                                <Cloud className="size-3.5" /> S3-compatible
                                            </button>
                                        </div>
                                    </div>
                                    <InputError className="mt-2" message={form.errors.storage_driver} />

                                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                            Profile name
                                            <input className={inputClass} value={form.data.storage_name} onChange={(event) => form.setData('storage_name', event.target.value)} required />
                                            <InputError message={form.errors.storage_name} />
                                        </label>
                                        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                            Storage prefix <span className="font-normal text-slate-500">(optional)</span>
                                            <input className={inputClass} value={form.data.prefix} onChange={(event) => form.setData('prefix', event.target.value)} placeholder="mpvault/" />
                                            <InputError message={form.errors.prefix} />
                                        </label>
                                    </div>

                                    {storageDriver === 's3' && (
                                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                                Bucket
                                                <input className={inputClass} value={form.data.bucket} onChange={(event) => form.setData('bucket', event.target.value)} required />
                                                <InputError message={form.errors.bucket} />
                                            </label>
                                            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                                Region
                                                <input className={inputClass} value={form.data.region} onChange={(event) => form.setData('region', event.target.value)} />
                                                <InputError message={form.errors.region} />
                                            </label>
                                            <label className="grid gap-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                                                Endpoint <span className="font-normal text-slate-500">(leave blank for AWS S3)</span>
                                                <input className={inputClass} type="url" value={form.data.endpoint} onChange={(event) => form.setData('endpoint', event.target.value)} placeholder="https://storage.example.com" />
                                                <InputError message={form.errors.endpoint} />
                                            </label>
                                            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                                Access key
                                                <input className={inputClass} autoComplete="off" value={form.data.access_key} onChange={(event) => form.setData('access_key', event.target.value)} required />
                                                <InputError message={form.errors.access_key} />
                                            </label>
                                            <label className="grid gap-1.5 text-sm font-medium text-slate-700">
                                                Secret key
                                                <input className={inputClass} type="password" autoComplete="new-password" value={form.data.secret_key} onChange={(event) => form.setData('secret_key', event.target.value)} required />
                                                <InputError message={form.errors.secret_key} />
                                            </label>
                                            <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
                                                <input type="checkbox" checked={form.data.path_style} onChange={(event) => form.setData('path_style', event.target.checked)} className="size-4 rounded border-slate-300 accent-emerald-700" />
                                                Use path-style requests
                                            </label>
                                        </div>
                                    )}
                                </div>

                                <InputError message={globalErrors?.installation} />
                                <button type="submit" disabled={form.processing} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-700/20 disabled:cursor-not-allowed disabled:opacity-60">
                                    {form.processing ? 'Creating your vault…' : 'Create vault'}
                                    {!form.processing && <ArrowRight className="size-4" />}
                                </button>
                                <p className="text-center text-xs leading-5 text-slate-500">
                                    S3 credentials are encrypted in the database. File contents stay private unless you create a share link.
                                </p>
                            </form>
                        </div>
                    </section>
                </div>
            </main>
        </>
    );
}
