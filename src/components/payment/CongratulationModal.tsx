import { CongratulationSlip } from "./CongratulationSlip";
import { X, Share2, Trophy, Loader2 } from 'lucide-react';
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button, IconButton } from "@/components/ui/Button";

interface CongratulationModalProps {
    modalRef: React.Ref<HTMLDialogElement>;
    shareRef: any;
    selectedUser: any;
    isSharing: boolean;
    onShare: () => void;
}

/** A winner's congratulation slip, with share. */
export const CongratulationModal = ({
    modalRef,
    shareRef,
    selectedUser,
    isSharing,
    onShare
}: CongratulationModalProps) => {
    return (
        <Sheet
            ref={modalRef}
            title={`แชร์ความยินดีกับ ${selectedUser?.name ?? ""}`}
            size="lg"
            header={
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2 sm:px-6">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-warning/10 text-warning">
                            <Trophy size={20} aria-hidden />
                        </span>
                        <div className="min-w-0">
                            <h2 className="text-lg font-bold leading-tight text-ink">แชร์ความยินดี</h2>
                            <p className="truncate text-sm text-ink-3">คุณ <span className="font-semibold text-warning">{selectedUser?.name}</span></p>
                        </div>
                    </div>
                    <IconButton aria-label="ปิด" onClick={(e) => closeSheetOf(e.currentTarget)}>
                        <X size={22} />
                    </IconButton>
                </div>
            }
            footer={
                <Button variant="success" className="w-full bg-warning-solid hover:bg-warning-solid hover:brightness-110" onClick={onShare} disabled={isSharing}>
                    {isSharing ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Share2 size={18} aria-hidden />}
                    <span>{isSharing ? 'กำลังสร้างรูป...' : 'แชร์ความยินดี'}</span>
                </Button>
            }
        >
            <CongratulationSlip selectedUser={selectedUser} shareRef={shareRef} />
        </Sheet>
    )
}
