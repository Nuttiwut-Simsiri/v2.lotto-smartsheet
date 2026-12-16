"use client"

import { useMemo, useRef, useState } from "react";
import { History, CalendarCheck, Check, RotateCcw, ChevronDown } from "lucide-react";
import { useRoundStore } from "@/hooks/useRoundStore";
import { useMainStore } from "@/hooks/useMainStore";
import { useClientStore } from "@/hooks/useClientStore";
import { MAX_HISTORY, type Round } from "@/domain/workspace";
import { roundReport } from "@/domain/roundReport";
import { agentPaysDealer } from "@/domain/settlement";
import { restoreRound } from "@/sync/cloudSync";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Button } from "@/components/ui/Button";
import type { Order } from "@/types/order";

const baht = (n: number) => (Number.isFinite(n) ? n.toLocaleString("th-TH") : "-");
const thaiDate = (ms?: number) =>
  ms ? new Date(ms).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }) : "-";

function RoundCard({ round, canReopen }: { round: Round; canReopen: boolean }) {
  const report = useMemo(() => roundReport(round), [round]);
  const { settlement } = report;
  const paysDealer = agentPaysDealer(settlement);
  const [open, setOpen] = useState(false);

  const results = [
    ["3 ตัวบน", round.results.top3digit],
    ["2 ตัวบน", round.results.top2digit],
    ["2 ตัวล่าง", round.results.bot2digit],
    ["3 ตัวล่าง", [round.results.bot3digit1, round.results.bot3digit2].filter(Boolean).join(" ")],
  ];
  const metrics = [
    { label: "ยอดรวมทั้งหมด", value: settlement.total, color: "text-ink" },
    { label: "รายได้ (20%)", value: settlement.commission, color: "text-success" },
    { label: "ยอดถูกหวย", value: settlement.prizes, color: "text-warning" },
    { label: paysDealer ? "จ่ายให้เจ้าเพิ่ม" : "เจ้าโอนให้เพิ่ม", value: Math.abs(settlement.dealerBalance), color: paysDealer ? "text-info" : "text-accent" },
    { label: "ค้างชำระ", value: settlement.outstanding, color: "text-danger" },
  ];

  const confirmRef = useRef<HTMLDialogElement>(null);

  return (
    <section className="glass-card p-6 border-line/50 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-ink flex items-center gap-2">
            <CalendarCheck size={20} className="text-accent" /> งวดปิดวันที่ {thaiDate(round.closedAt)}
          </h2>
          <p className="text-ink-3 text-sm mt-1">
            เริ่ม {thaiDate(round.startedAt)} · ลูกค้า {report.customers.length} คน · ถูกรางวัล {report.winnerCount} รายการ
          </p>
        </div>
        {canReopen && (
          <>
            <Button onClick={() => confirmRef.current?.showModal()}>
              <RotateCcw size={18} aria-hidden /> นำกลับมาเป็นงวดปัจจุบัน
            </Button>
            <ConfirmDialog
              ref={confirmRef}
              title="นำงวดนี้กลับมาเป็นงวดปัจจุบัน?"
              confirmLabel="นำกลับมา"
              onConfirm={() => restoreRound(round.id)}
            >
              <p>งวดที่ปิดวันที่ {thaiDate(round.closedAt)} จะกลับมาเป็นงวดปัจจุบัน แก้ไขและเพิ่มรายการได้ตามปกติ</p>
            </ConfirmDialog>
          </>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {results.map(([label, value]) => (
          <div key={label} className="bg-surface/60 rounded-xl px-3 py-2">
            <div className="text-xs text-ink-3">{label}</div>
            <div className="font-mono font-bold text-ink text-lg">{value || "-"}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-xl px-3 py-2 border border-line/60">
            <div className="text-xs text-ink-3">{m.label}</div>
            <div className={`font-mono font-bold text-base ${m.color}`}>{baht(m.value)}</div>
          </div>
        ))}
      </div>

      <div>
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex items-center gap-2 text-sm font-medium text-ink-2 hover:text-ink"
        >
          <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} /> รายละเอียดรายบุคคล
        </button>
        {open && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-ink-3 text-left">
                  <th className="py-2 pr-3 font-medium">ชื่อ</th>
                  <th className="py-2 pr-3 font-medium">หมายเลข</th>
                  <th className="py-2 pr-3 font-medium text-right">ยอด</th>
                  <th className="py-2 pr-3 font-medium text-center">ชำระแล้ว</th>
                  <th className="py-2 font-medium text-right">ถูกรางวัล</th>
                </tr>
              </thead>
              <tbody>
                {report.customers.map((c) => (
                  <tr key={c.name} className="border-t border-line/60">
                    <td className="py-2 pr-3 font-medium text-customer" style={{ "--customer": c.color } as React.CSSProperties}>{c.name}</td>
                    <td className="py-2 pr-3 font-mono text-ink-2">{c.numbers}</td>
                    <td className="py-2 pr-3 font-mono text-right text-ink">{baht(c.sum)}</td>
                    <td className="py-2 pr-3 text-center">{c.isPaid ? <Check size={16} className="inline text-success" aria-label="ชำระแล้ว" /> : <span className="text-ink-3">-</span>}</td>
                    <td className="py-2 font-mono text-right text-warning">{c.prize ? baht(c.prize) : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default function HistoryPage() {
  const history = useClientStore(useRoundStore, (s: { history: Round[] }) => s.history);
  const currentOrders = useClientStore(useMainStore, (s: { orders: Order[] }) => s.orders);
  const canReopen = (currentOrders?.length ?? 1) === 0;

  return (
    <div className="animate-fade-in">
      <PageHeader
        icon={History}
        title="ประวัติงวดย้อนหลัง"
        subtitle={`เก็บ ${MAX_HISTORY} งวดล่าสุด ดูได้อย่างเดียว${history && history.length > 0 && !canReopen ? " · นำงวดเก่ากลับมาได้เมื่องวดปัจจุบันยังไม่มีรายการ" : ""}`}
      />

      {history === undefined ? null : history.length === 0 ? (
        <div className="glass-card">
          <EmptyState icon={History} title="ยังไม่มีงวดที่ปิด">
            เมื่อกด &quot;เริ่มงวดใหม่&quot; ที่หน้าแรก งวดปัจจุบันจะถูกเก็บไว้ที่นี่
          </EmptyState>
        </div>
      ) : (
        <div className="space-y-6">
          {history.map((round) => (
            <RoundCard key={round.id} round={round} canReopen={canReopen} />
          ))}
        </div>
      )}
    </div>
  );
}
