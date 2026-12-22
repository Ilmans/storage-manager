import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import WorkspaceButton from '@/components/workspace-button';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    confirmLabel: string;
    pending?: boolean;
    onConfirm: () => void;
};

export default function ConfirmActionDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel,
    pending = false,
    onConfirm,
}: Props) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="border-slate-200 bg-white text-slate-950 sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="leading-6 text-slate-600">
                        {description}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="sm:gap-2">
                    <WorkspaceButton
                        tone="secondary"
                        size="default"
                        type="button"
                        onClick={() => onOpenChange(false)}
                        disabled={pending}
                    >
                        Cancel
                    </WorkspaceButton>
                    <WorkspaceButton
                        tone="danger"
                        size="default"
                        type="button"
                        onClick={onConfirm}
                        disabled={pending}
                    >
                        {pending ? 'Working…' : confirmLabel}
                    </WorkspaceButton>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
