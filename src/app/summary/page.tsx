"use client"

import AdminSummaryTable from "@/components/admin/AdminSummaryTable";
import SummaryTable from "@/components/summary/SummaryTable";
import { BarChart3, PieChart, Wallet } from 'lucide-react';
import { PageHeader } from "@/components/ui/PageHeader";
import { useClientStore } from "@/hooks/useClientStore";
import { useMainStore } from "@/hooks/useMainStore";
import type { SummaryOrder } from "@/types/order";

/** Time of the last successful cloud sync (it used to show the page's render time). */
function LastSynced() {
  const lastSynced = useClientStore(useMainStore, (s: { lastSynced: number | null }) => s.lastSynced)
  return (
    <span className="rounded-full bg-surface-2 px-3 py-1 text-xs text-ink-2">
      {lastSynced ? `ซิงก์ล่าสุด ${new Date(lastSynced).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })}` : 'ยังไม่ได้ซิงก์'}
    </span>
  )
}

/** How many customers have paid, e.g. "จ่ายแล้ว 1/4 คน". */
function PaidCount() {
  const summaryOrders = useClientStore(useMainStore, (s: { summaryOrders: SummaryOrder[] }) => s.summaryOrders)
  if (!summaryOrders) return null
  const customers = summaryOrders.filter((s) => s.name)
  return (
    <span className="ml-1 text-sm font-normal text-ink-3">
      จ่ายแล้ว {customers.filter((s) => s.isPaid).length}/{customers.length} คน
    </span>
  )
}

export default function SummaryPage() {
  const sumHeaders = ["ชื่อ", "หมายเลข", "บน", "โต๊ด", "ล่าง", "รวม", "จ่ายเงิน"]

  return (
    <div className="animate-fade-in">
      <PageHeader icon={BarChart3} title="สรุปยอดการซื้อขาย" subtitle="ยอดขาย ยอดชำระ และยอดที่ต้องเคลียร์กับเจ้า" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
        {/* Financial Summary Cards */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 border-line/50">
            <div className="flex items-center gap-2 text-ink-2 text-sm font-semibold mb-6">
              <Wallet size={16} /> สรุปการเงิน
            </div>
            <AdminSummaryTable />
          </div>

          <div className="glass-card p-6 border-line/50 bg-accent/5">
            <div className="flex items-center gap-2 text-accent text-sm font-semibold mb-4">
              <PieChart size={16} /> ข้อมูลเพิ่มเติม
            </div>
            <p className="text-ink-2 text-sm leading-relaxed">
              ระบบคำนวณกำไรโดยหักเปอร์เซ็นต์ (20%) และคำนวณยอดที่ต้องโอนระหว่างตัวแทนโดยอัตโนมัติ
            </p>
          </div>
        </div>

        {/* Orders Table */}
        <div className="lg:col-span-2">
          <div className="glass-card border-line/50 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/50 p-4 sm:p-6">
              <h3 className="font-semibold text-ink">รายละเอียดรายบุคคล <PaidCount /></h3>
              <LastSynced />
            </div>
            <SummaryTable headers={sumHeaders} />
          </div>
        </div>
      </div>
    </div>
  )
}
