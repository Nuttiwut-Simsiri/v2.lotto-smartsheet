"use client"
import { FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useBillSheet } from "@/components/payment/useBillSheet";
import { useMainStore } from "@/hooks/useMainStore";

/**
 * "ดูบิล" on the customer page. Loaded on demand (see CustomerSheet), so the
 * slip's QR and image libraries stay out of the home page's first load.
 */
export default function CustomerBillButton({ name }: { name: string }) {
    const summary = useMainStore((s) => s.summaryOrders.find((o) => o.name === name));
    const { openBill, billSheet } = useBillSheet();
    return (
        <>
            <Button onClick={() => summary && openBill(summary)} disabled={!summary}>
                <FileText size={18} aria-hidden /> ดูบิล
            </Button>
            {billSheet}
        </>
    );
}
