import { Link, router, usePage } from '@inertiajs/react';
import {
    Cloud,
    Database,
    Files,
    HardDrive,
    Link2,
    Menu,
    Plus,
    ShieldCheck,
    X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import WorkspaceButton from '@/components/workspace-button';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';

export type WorkspaceProfile = {
    id: number;
    name: string;
    driver: 'local' | 's3';
    is_default: boolean;
    is_active: boolean;
};

type WorkspaceSection = 'files' | 'shares' | 'storage';

type Props = {
    activeSection: WorkspaceSection;
    profiles: WorkspaceProfile[];
    activeProfileId?: number | null;
    pageTitle: string;
    children: ReactNode;
    onProfileSelect?: (profile: WorkspaceProfile) => void;
};

const navigation = [
    { label: 'My files', href: '/files', section: 'files', icon: Files },
    {
        label: 'Shared links',
        href: '/shares',
        section: 'shares',
        icon: Link2,
    },
    {
        label: 'Storage locations',
        href: '/storage',
        section: 'storage',
        icon: Database,
    },
] as const;

export default function WorkspaceLayout({
    activeSection,
    profiles,
    activeProfileId = null,
    pageTitle,
    children,
    onProfileSelect,
}: Props) {
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    const { auth } = usePage().props;
    const getInitials = useInitials();

    function openProfile(profile: WorkspaceProfile) {
        if (!profile.is_active) {
            return;
        }

        if (onProfileSelect) {
            onProfileSelect(profile);
        } else {
            router.get('/files', { profile: profile.id });
        }
        setMobileNavOpen(false);
    }

    return (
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
                    <span className="grid size-10 place-items-center rounded-xl bg-slate-900 text-white">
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
                        className="ml-auto grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 md:hidden"
                        aria-label="Close navigation"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <nav
                    aria-label="Main navigation"
                    className="space-y-1 px-3 py-5"
                >
                    {navigation.map((item) => {
                        const active = item.section === activeSection;
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.section}
                                href={item.href}
                                onClick={() => setMobileNavOpen(false)}
                                aria-current={active ? 'page' : undefined}
                                className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm transition ${
                                    active
                                        ? 'bg-indigo-50 font-semibold text-indigo-950'
                                        : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                                }`}
                            >
                                <Icon
                                    className={`size-[18px] ${active ? 'text-indigo-700' : ''}`}
                                />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>

                <div className="flex items-center justify-between px-6 pt-3 pb-2">
                    <h2 className="text-xs font-semibold text-slate-500">
                        Connected locations
                    </h2>
                    <Link
                        href="/storage"
                        onClick={() => setMobileNavOpen(false)}
                        className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        aria-label="Manage storage locations"
                        title="Manage storage locations"
                    >
                        <Plus className="size-4" />
                    </Link>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                    {profiles.length ? (
                        <div className="space-y-1">
                            {profiles.map((profile) => {
                                const selected =
                                    activeSection === 'files' &&
                                    profile.id === activeProfileId;
                                const Icon =
                                    profile.driver === 'local'
                                        ? HardDrive
                                        : Cloud;

                                return (
                                    <button
                                        key={profile.id}
                                        type="button"
                                        disabled={!profile.is_active}
                                        onClick={() => openProfile(profile)}
                                        aria-current={
                                            selected ? 'location' : undefined
                                        }
                                        className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left transition focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${
                                            selected
                                                ? 'bg-slate-100 text-slate-950'
                                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                                        }`}
                                    >
                                        <Icon
                                            className={`size-[18px] shrink-0 ${
                                                selected
                                                    ? 'text-indigo-700'
                                                    : 'text-slate-500'
                                            }`}
                                        />
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-[13px] font-medium">
                                                {profile.name}
                                            </span>
                                            <span className="mt-0.5 block text-[11px] text-slate-500">
                                                {profile.driver === 'local'
                                                    ? 'Local storage'
                                                    : 'S3-compatible'}
                                            </span>
                                        </span>
                                        {profile.is_default && (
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
                            Connect a location to start browsing.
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

                <div className="border-t border-slate-100 px-4 py-3">
                    <p className="mb-3 flex items-start gap-2.5 px-1 text-xs leading-5 text-slate-500">
                        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-slate-400" />
                        Files stay in their provider. Only share copies are
                        stored in MPVault.
                    </p>
                    {auth.user && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <button
                                    type="button"
                                    className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-indigo-500/30 focus-visible:outline-none"
                                >
                                    <Avatar className="size-9">
                                        <AvatarImage
                                            src={auth.user.avatar}
                                            alt={auth.user.name}
                                        />
                                        <AvatarFallback className="bg-slate-100 text-slate-700">
                                            {getInitials(auth.user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-medium text-slate-800">
                                            {auth.user.name}
                                        </span>
                                        <span className="block truncate text-xs text-slate-500">
                                            Account & sign out
                                        </span>
                                    </span>
                                </button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent
                                align="start"
                                side="top"
                                className="w-56"
                            >
                                <UserMenuContent user={auth.user} />
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </aside>

            <main className="min-h-screen md:pl-[264px]">
                <div className="mx-auto max-w-[1680px] px-5 pb-12 sm:px-8 lg:px-10">
                    <div className="flex h-[68px] items-center gap-3 border-b border-slate-200/80 md:hidden">
                        <WorkspaceButton
                            tone="secondary"
                            size="icon"
                            className="size-10 p-0"
                            type="button"
                            onClick={() => setMobileNavOpen(true)}
                            aria-label="Open navigation"
                            aria-expanded={mobileNavOpen}
                        >
                            <Menu className="size-[18px]" />
                        </WorkspaceButton>
                        <span className="truncate text-sm font-semibold text-slate-900">
                            {pageTitle}
                        </span>
                    </div>
                    {children}
                </div>
            </main>
        </div>
    );
}
