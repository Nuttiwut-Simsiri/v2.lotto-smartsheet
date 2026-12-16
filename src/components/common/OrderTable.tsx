"use client"
import React from 'react';
import { Smartphone } from 'lucide-react';
import { useMainStore } from '@/hooks/useMainStore';
import { useMounted } from '@/hooks/useMounted';
import NumberRow from "@/components/common/NumberRow";
import { EmptyState } from "@/components/ui/EmptyState";

export const OrderTable = () => {
    // Read the store directly. The older useCustomStore() copy lagged one
    // store change behind on this server-rendered page, so the table stayed
    // hidden until the first cloud sync finished (about 4.5 s when it failed).
    const orders = useMainStore((state) => state.orders)
    const filterKeyword = useMainStore((state) => state.filterKeyword)
    const mounted = useMounted()

    const loaded = mounted;
    const tableHeaders = ["ชื่อ", "หมายเลข", "บน", "โต๊ด", "ล่าง", "รวม"];

    const filteredOrders = React.useMemo(() => {
        return filterKeyword === "ทั้งหมด"
            ? orders
            : orders.filter((el) => el.name === filterKeyword);
    }, [orders, filterKeyword]);

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-xl font-display font-semibold text-ink">
                    รายการสั่งซื้อ <span className="text-ink-3 text-base font-normal ml-2">({mounted ? orders.length : 0} รายการ)</span>
                </h3>
            </div>

            {/* Nothing until the stored data has loaded: an empty state shown
                before that would wrongly say there are no orders. */}
            {!loaded ? null : filteredOrders.length === 0 ? (
                <div className="glass-card">
                    <EmptyState icon={Smartphone} title={orders.length === 0 ? "ยังไม่มีรายการในงวดนี้" : "ไม่มีรายการของลูกค้าคนนี้"}>
                        {orders.length === 0 ? <>กด &quot;เพิ่ม&quot; ด้านบนเพื่อบันทึกรายการแรก</> : <>เลือก &quot;ทั้งหมดทุกรายชื่อ&quot; เพื่อดูรายการทั้งหมด</>}
                    </EmptyState>
                </div>
            ) : (
                <div className="glass-card overflow-hidden">
                    <div className="overflow-x-auto min-w-full">
                        <div className="min-w-[600px]">
                            <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1fr] bg-surface/50 border-b border-line p-4">
                                {tableHeaders.map((header) => (
                                    <div key={header} className="text-xs font-bold text-ink-2 text-center px-2">
                                        {header}
                                    </div>
                                ))}
                            </div>
                            <div className="divide-y divide-line/50">
                                {filteredOrders.map((rowData, index) => (
                                    <NumberRow rowData={rowData} key={rowData.id} index={index} />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
