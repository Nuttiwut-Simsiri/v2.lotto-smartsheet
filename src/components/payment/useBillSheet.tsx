"use client"
import { useMemo, useRef, useState, type ReactNode } from "react";
import { toJpeg } from 'html-to-image';
import { dataUrlToBlob, downloadBlob } from '@/utils/dataUrl';
import { CONGRATS_PAGE } from './congratsTier';
import { useMainStore } from "@/hooks/useMainStore";
import { useRoundStore } from "@/hooks/useRoundStore";
import { pastDebts, type PastDebt } from "@/domain/customers";
import type { SummaryOrder } from "@/types/order";
import { BillDetailsModal } from "./BillDetailsModal";

/**
 * A customer's bill slip and its share action, shared by the summary table and
 * the customer page (Milestone 5). Moved out of SummaryTable unchanged: the
 * slip markup and the image settings are the same as before.
 */
export function useBillSheet(): { openBill: (customer: SummaryOrder) => void; billSheet: ReactNode } {
    const orders = useMainStore((state) => state.orders)

    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [isSharing, setIsSharing] = useState(false);
    const [showQRCode, setShowQRCode] = useState(true);
    // Unpaid earlier rounds go on the bill and into the QR amount (owner's choice 2026-12-17); can be left off per bill
    const [debts, setDebts] = useState<PastDebt[]>([]);
    const [includeDebts, setIncludeDebts] = useState(true);
    const modalRef = useRef<HTMLDialogElement>(null);
    const shareRef = useRef<HTMLDivElement>(null);

    // Calculate category breakdown for summary table
    const categoryBreakdown = useMemo(() => {
        return selectedUser?.details?.reduce((acc: any, curr: any) => {
            acc.top += (curr.top || 0);
            acc.tod += (curr.tod || 0);
            acc.bot += (curr.bot || 0);
            return acc;
        }, { top: 0, tod: 0, bot: 0 }) || { top: 0, tod: 0, bot: 0 };
    }, [selectedUser]);

    const openBill = (userSummary: SummaryOrder) => {
        const userDetails = orders.filter((o) => o.name === userSummary.name);
        setSelectedUser({ ...userSummary, details: userDetails });
        setDebts(pastDebts(useRoundStore.getState().history, userSummary.name));
        setIncludeDebts(true);
        modalRef.current?.showModal();
    }

    const sharingRef = useRef(false);

    const handleShare = async () => {
        if (!shareRef.current || sharingRef.current) return;

        sharingRef.current = true;
        setIsSharing(true);

        try {
            const dataUrl = await toJpeg(shareRef.current, {
                cacheBust: true,
                backgroundColor: CONGRATS_PAGE.background,
                // 95% looks the same and keeps the file small enough to send quickly
                quality: 0.95,
                pixelRatio: 3,
                canvasWidth: 720,
                style: {
                    margin: '0',
                    width: '720px',
                }
            });

            const blob = dataUrlToBlob(dataUrl);
            const fileName = `lotto-summary-${selectedUser?.name}-${Date.now()}.jpeg`;
            const file = new File([blob], fileName, { type: 'image/jpeg' });

            if (navigator.share && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    files: [file],
                    title: `สรุปยอดคุณ ${selectedUser?.name}`,
                    text: `รายการสั่งซื้อลอตเตอรี่ของคุณ ${selectedUser?.name}`
                });
            } else {
                downloadBlob(blob, fileName);
            }
        } catch (err) {
            console.error('Sharing failed', err);
        } finally {
            sharingRef.current = false;
            setIsSharing(false);
        }
    }

    const billSheet = (
        <BillDetailsModal
            modalRef={modalRef}
            shareRef={shareRef}
            selectedUser={selectedUser}
            categoryBreakdown={categoryBreakdown}
            isSharing={isSharing}
            showQRCode={showQRCode}
            onShowQRCodeChange={setShowQRCode}
            debts={debts}
            includeDebts={includeDebts}
            onIncludeDebtsChange={setIncludeDebts}
            onShare={handleShare}
        />
    );

    return { openBill, billSheet };
}
