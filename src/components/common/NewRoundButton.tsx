"use client"
import React, { useRef } from 'react';
import { CalendarPlus } from 'lucide-react';
import { beginNewRound } from '@/sync/cloudSync';
import { MAX_HISTORY } from '@/domain/workspace';

// Replaces "ลบทั้งหมด" (Milestone 2): the round is closed and kept in history
// instead of being deleted, so it can still be viewed or reopened.
export const NewRoundButton = () => {
    const modalRef = useRef<HTMLDialogElement>(null);

    return (
        <>
            <button
                onClick={() => modalRef.current?.showModal()}
                className="flex items-center gap-2 px-6 py-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-2xl transition-all duration-300 font-medium group"
            >
                <CalendarPlus size={20} className="group-hover:rotate-12 transition-transform" />
                <span>เริ่มงวดใหม่</span>
            </button>
            <dialog id="new_round_modal" className="modal modal-middle md:modal-bottom" ref={modalRef}>
                <div className="modal-box glass-card border-zinc-800/50 p-8 bg-zinc-950">
                    <h3 className="font-bold text-2xl text-white font-display">ปิดงวดนี้และเริ่มงวดใหม่?</h3>
                    <div className="py-6 text-zinc-400 space-y-2">
                        <p>รายการ ยอดชำระ และผลรางวัลของงวดนี้จะถูกเก็บไว้ในหน้า &quot;ประวัติ&quot; แล้วเริ่มงวดใหม่ที่ว่างเปล่า</p>
                        <p>เลขจ่ายครึ่งยังคงเดิม แก้ไขได้ที่หน้ารางวัล</p>
                        <p className="text-zinc-500 text-sm">ประวัติเก็บ {MAX_HISTORY} งวดล่าสุด งวดที่เก่ากว่านั้นจะถูกลบ</p>
                    </div>
                    <div className="modal-action gap-3">
                        <form method="dialog" className="flex gap-3 w-full sm:w-auto">
                            <button className="flex-1 sm:flex-none px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition-all font-medium">ยกเลิก</button>
                            <button
                                className="flex-1 sm:flex-none px-8 py-3 bg-red-600 hover:bg-red-500 text-white rounded-xl transition-all shadow-lg shadow-red-600/20 font-medium"
                                onClick={() => void beginNewRound()}
                            >
                                ยืนยันเริ่มงวดใหม่
                            </button>
                        </form>
                    </div>
                </div>
                <form method="dialog" className="modal-backdrop bg-black/80 backdrop-blur-sm">
                    <button>close</button>
                </form>
            </dialog>
        </>
    );
};
