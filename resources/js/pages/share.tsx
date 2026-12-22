import { Head } from '@inertiajs/react';
import { Download, HardDrive, Image as ImageIcon, LockKeyhole } from 'lucide-react';
import { formatBytes } from '@/lib/format-bytes';

type Props = {
    file: {
        name: string;
        mime_type: string;
        size: number;
        previewable: boolean;
    };
    expiresAt: string | null;
    allowDownload: boolean;
    previewUrl: string;
    downloadUrl: string;
};

export default function PublicShare({ file, expiresAt, allowDownload, previewUrl, downloadUrl }: Props) {
    return (
        <>
            <Head title={`${file.name} · Shared file`} />
            <main className="flex min-h-svh items-center justify-center bg-[#f4f6f5] px-5 py-10">
                <div className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_24px_70px_-40px_rgba(15,23,42,0.35)]">
                    <header className="flex items-center justify-between border-b border-slate-200 px-6 py-5 sm:px-8">
                        <div className="flex items-center gap-2.5">
                            <span className="grid size-9 place-items-center rounded-lg bg-emerald-700 text-white">
                                <HardDrive className="size-[17px]" />
                            </span>
                            <span className="font-semibold tracking-tight text-slate-900">MPVault</span>
                        </div>
                        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                            <LockKeyhole className="size-3.5" /> Secure shared file
                        </span>
                    </header>
                    <div className="p-6 sm:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-5">
                            <div className="flex min-w-0 items-start gap-4">
                                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
                                    <ImageIcon className="size-5" />
                                </span>
                                <div className="min-w-0">
                                    <h1 className="break-words text-xl font-semibold tracking-tight text-slate-950">{file.name}</h1>
                                    <p className="mt-1 text-sm text-slate-500">{file.mime_type} · {formatBytes(file.size)}</p>
                                    {expiresAt && <p className="mt-2 text-xs text-slate-500">Link expires {new Date(expiresAt).toLocaleString()}</p>}
                                </div>
                            </div>
                            {allowDownload && (
                                <a href={downloadUrl} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-700/20">
                                    <Download className="size-4" /> Download
                                </a>
                            )}
                        </div>
                        {file.previewable ? (
                            <div className="mt-7 grid min-h-72 place-items-center rounded-xl border border-slate-200 bg-slate-50 p-4">
                                <img src={previewUrl} alt={file.name} className="max-h-[65vh] max-w-full rounded-lg object-contain" />
                            </div>
                        ) : (
                            <div className="mt-7 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
                                <p className="text-sm font-medium text-slate-800">Preview isn’t available for this file type.</p>
                                <p className="mt-1 text-sm text-slate-500">{allowDownload ? 'Use the download button to open the file on your device.' : 'The owner shared this file for viewing details only.'}</p>
                            </div>
                        )}
                    </div>
                    <footer className="border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-500 sm:px-8">
                        Shared securely from MPVault
                    </footer>
                </div>
            </main>
        </>
    );
}
