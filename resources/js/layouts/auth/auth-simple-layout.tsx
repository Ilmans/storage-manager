import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh items-center justify-center bg-[#f7f8fb] px-5 py-8 text-slate-900 [color-scheme:light] sm:px-6">
            <div className="w-full max-w-[420px]">
                <div className="mb-5 flex justify-center">
                    <Link
                        href={home()}
                        className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-950"
                    >
                        <span className="grid size-9 place-items-center rounded-xl bg-slate-900 text-white">
                            <AppLogoIcon
                                className="size-[19px]"
                                strokeWidth={2.1}
                            />
                        </span>
                        <span className="text-lg">MPVault</span>
                    </Link>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_14px_40px_-24px_rgba(15,23,42,0.28)] sm:p-8">
                    <div className="mb-6 space-y-1.5 text-center">
                        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-slate-950">
                            {title}
                        </h1>
                        <p className="text-sm leading-6 text-slate-500">
                            {description}
                        </p>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
}
