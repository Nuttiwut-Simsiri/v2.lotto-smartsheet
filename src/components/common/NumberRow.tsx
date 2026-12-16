"use client"
import React from 'react';
import { stringToColor } from '@/utils/colors';

const NRow = React.memo(({ rowData }: any) => {
    if (!rowData) return null;

    const topValue = rowData.top ?? 0;
    const todValue = rowData.tod ?? 0;
    const botValue = rowData.bot ?? 0;
    const sumValue = rowData.sum ?? 0;

    const customerColor = rowData.color || stringToColor(rowData.name || "Default");

    return (
        <div className="grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr_1fr] items-center p-3 hover:bg-surface-2/30 transition-colors group relative overflow-hidden">
            {/* Subtle color highlight on the far left */}
            <div
                className="absolute left-0 top-0 bottom-0 w-1 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ backgroundColor: customerColor }}
            />

            <div className="text-sm font-bold px-2 truncate text-customer" style={{ "--customer": customerColor } as React.CSSProperties}>
                {rowData.name || "-"}
            </div>

            <div className="text-base font-mono font-semibold text-center text-accent">
                {rowData.number || "-"}
            </div>

            <div className="text-sm text-center text-ink-2">
                {topValue === 0 ? "-" : topValue.toLocaleString()}
            </div>

            <div className="text-sm text-center text-ink-2">
                {todValue === 0 ? "-" : todValue.toLocaleString()}
            </div>

            <div className="text-sm text-center text-ink-2">
                {botValue === 0 ? "-" : botValue.toLocaleString()}
            </div>

            <div className="text-base font-bold text-center text-success">
                {sumValue === 0 ? "-" : sumValue.toLocaleString()}
            </div>
        </div>
    );
});
NRow.displayName = "NumberRow";

export default NRow;

