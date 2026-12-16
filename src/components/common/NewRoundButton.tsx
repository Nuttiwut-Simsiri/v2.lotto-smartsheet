"use client"
import React, { useRef } from 'react';
import { CalendarPlus } from 'lucide-react';
import { beginNewRound } from '@/sync/cloudSync';
import { MAX_HISTORY } from '@/domain/workspace';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

// Replaces "ลบทั้งหมด" (Milestone 2): the round is closed and kept in history
// instead of being deleted, so it can still be viewed or reopened.
export const NewRoundButton = () => {
    const dialogRef = useRef<HTMLDialogElement>(null);

    return (
        <>
            <Button variant="danger-soft" onClick={() => dialogRef.current?.showModal()}>
                <CalendarPlus size={20} aria-hidden />
                <span>เริ่มงวดใหม่</span>
            </Button>
            <ConfirmDialog
                ref={dialogRef}
                title="ปิดงวดนี้และเริ่มงวดใหม่?"
                confirmLabel="ยืนยันเริ่มงวดใหม่"
                tone="danger"
                onConfirm={() => void beginNewRound()}
            >
                <p>รายการ ยอดชำระ และผลรางวัลของงวดนี้จะถูกเก็บไว้ในหน้า &quot;ประวัติ&quot; แล้วเริ่มงวดใหม่ที่ว่างเปล่า</p>
                <p>เลขจ่ายครึ่งยังคงเดิม แก้ไขได้ที่หน้ารางวัล</p>
                <p className="text-sm text-ink-3">ประวัติเก็บ {MAX_HISTORY} งวดล่าสุด งวดที่เก่ากว่านั้นจะถูกลบ</p>
            </ConfirmDialog>
        </>
    );
};
