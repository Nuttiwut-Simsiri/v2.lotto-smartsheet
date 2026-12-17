"use client"
import { Cloud, CloudOff, RefreshCw } from "lucide-react"
import { useMainStore } from "@/hooks/useMainStore"
import { useSyncStatus } from "@/hooks/useSyncStatus"

/** Cloud sync state, in words for screen readers and as an icon. */
export function SyncStatus() {
    const isSyncing = useSyncStatus((state) => state.status === "saving")
    const lastSynced = useMainStore((state) => state.lastSynced)
    const syncFailed = useSyncStatus((state) => state.status === "error")

    if (isSyncing) {
        return (
            <span role="status" className="flex h-11 items-center gap-1.5 px-2 text-sm text-accent">
                <RefreshCw size={18} className="animate-spin motion-reduce:animate-none" aria-hidden />
                <span className="hidden sm:inline">กำลังซิงก์</span>
                <span className="sr-only sm:hidden">กำลังซิงก์</span>
            </span>
        )
    }
    if (syncFailed) {
        return (
            <span
                role="status"
                className="flex h-11 items-center gap-1.5 px-2 text-sm font-medium text-danger"
                title="ข้อมูลยังเก็บอยู่ในเครื่องนี้ จะซิงก์อีกครั้งเมื่อเปิดแอปหรือแก้ไขข้อมูล"
            >
                <CloudOff size={18} aria-hidden /> ซิงก์ไม่สำเร็จ
            </span>
        )
    }
    return (
        <span role="status" className="flex h-11 items-center px-2" title={lastSynced ? "ซิงก์แล้ว" : "ยังไม่ได้ซิงก์"}>
            {lastSynced ? <Cloud size={18} className="text-success" aria-hidden /> : <CloudOff size={18} className="text-ink-4" aria-hidden />}
            <span className="sr-only">{lastSynced ? "ซิงก์แล้ว" : "ยังไม่ได้ซิงก์"}</span>
        </span>
    )
}
