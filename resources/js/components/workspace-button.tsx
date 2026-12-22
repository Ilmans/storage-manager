import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Tone = 'primary' | 'secondary' | 'quiet' | 'danger';

type Props = Omit<React.ComponentProps<typeof Button>, 'variant'> & {
    tone?: Tone;
};

const toneStyles: Record<Tone, string> = {
    primary:
        'bg-slate-900 text-white shadow-none hover:bg-slate-800 focus-visible:ring-slate-900/25',
    secondary:
        'border-slate-200 bg-white text-slate-700 shadow-none hover:bg-slate-50 hover:text-slate-950',
    quiet: 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
    danger:
        'border-rose-200 bg-rose-50 text-rose-800 shadow-none hover:bg-rose-100 focus-visible:ring-rose-500/30',
};

export default function WorkspaceButton({
    className,
    tone = 'secondary',
    size = 'lg',
    ...props
}: Props) {
    const variant =
        tone === 'primary'
            ? 'default'
            : tone === 'quiet'
              ? 'ghost'
              : 'outline';

    return (
        <Button
            {...props}
            variant={variant}
            size={size}
            className={cn(
                'rounded-lg px-4 font-medium shadow-none',
                toneStyles[tone],
                className,
            )}
        />
    );
}
