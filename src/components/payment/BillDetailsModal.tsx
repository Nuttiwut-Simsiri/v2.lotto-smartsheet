import { BillSlip } from "./BillSlip";
import { X, Share2, Loader2 } from 'lucide-react';
import { Sheet, closeSheetOf } from "@/components/ui/Sheet";
import { Button, IconButton } from "@/components/ui/Button";

interface BillDetailsModalProps {
    modalRef: React.Ref<HTMLDialogElement>;
    shareRef: any;
    selectedUser: any;
    categoryBreakdown: any;
    isSharing: boolean;
    showQRCode: boolean;
    onShowQRCodeChange: (show: boolean) => void;
    onShare: () => void;
}

/** The customer's bill slip, with QR on/off and share. */
export const BillDetailsModal = ({
    modalRef,
    shareRef,
    selectedUser,
    categoryBreakdown,
    isSharing,
    showQRCode,
    onShowQRCodeChange,
    onShare
}: BillDetailsModalProps) => {
    return (
        <Sheet
            ref={modalRef}
            title={`บิลของ ${selectedUser?.name ?? ""}`}
            size="lg"
            header={
                <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2 sm:px-6">
                    <h2 className="text-lg font-bold text-ink">รายละเอียดบิล</h2>
                    <IconButton aria-label="ปิด" onClick={(e) => closeSheetOf(e.currentTarget)}>
                        <X size={22} />
                    </IconButton>
                </div>
            }
            footer={
                <div className="flex items-center gap-3">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 text-ink-2">
                        <input
                            type="checkbox"
                            className="h-5 w-5 accent-[var(--success-solid)]"
                            checked={showQRCode}
                            onChange={(e) => onShowQRCodeChange(e.target.checked)}
                        />
                        <span className="text-sm font-medium">แสดง QR พร้อมเพย์</span>
                    </label>
                    <Button variant="success" className="ml-auto" onClick={onShare} disabled={isSharing}>
                        {isSharing ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Share2 size={18} aria-hidden />}
                        <span>{isSharing ? 'กำลังสร้างรูป...' : 'แชร์สลิป'}</span>
                    </Button>
                </div>
            }
        >
            <BillSlip
                shareRef={shareRef}
                selectedUser={selectedUser}
                categoryBreakdown={categoryBreakdown}
                showQRCode={showQRCode}
            />
        </Sheet>
    );
};
