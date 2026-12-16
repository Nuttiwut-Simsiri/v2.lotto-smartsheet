"use client"

import { useMemo, useState } from "react";
import { History, CalendarCheck, Check, RotateCcw, ChevronDown } from "lucide-react";
import { useRoundStore } from "@/hooks/useRoundStore";
import { useMainStore } from "@/hooks/useMainStore";
import useCustomStore from "@/hooks/useCustomStore";
import { MAX_HISTORY, type Round } from "@/domain/workspace";
import { roundReport } from "@/domain/roundReport";
import { agentPaysDealer } from "@/domain/settlement";
import { restoreRound } from "@/sync/cloudSync";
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
    { label: "ยอดรวมทั้งหมด", value: settlement.total, color: "text-white" },
    { label: "รายได้ (20%)", value: settlement.commission, color: "text-emerald-400" },
    { label: "ยอดถูกหวย", value: settlement.prizes, color: "text-yellow-400" },
    { label: paysDealer ? "จ่ายให้เจ้าเพิ่ม" : "เจ้าโอนให้เพิ่ม", value: Math.abs(settlement.dealerBalance), color: paysDealer ? "text-purple-400" : "text-blue-400" },
    { label: "ค้างชำระ", value: settlement.outstanding, color: "text-red-400" },
  ];

  const onReopen = () => {
    if (window.confirm(`นำงวดที่ปิดวันที่ ${thaiDate(round.closedAt)} กลับมาเป็นงวดปัจจุบัน?`)) restoreRound(round.id);
  };

  return (
    <section className="glass-card p-6 border-zinc-800/50 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <CalendarCheck size={20} className="text-blue-500" /> งวดปิดวันที่ {thaiDate(round.closedAt)}
          </h2>
          <p className="text-zinc-500 text-sm mt-1">
            เริ่ม {thaiDate(round.startedAt)} · ลูกค้า {report.customers.length} คน · ถูกรางวัล {report.winnerCount} รายการ
          </p>
        </div>
        {canReopen && (
          <button
            onClick={onReopen}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-xl text-sm font-medium border border-zinc-800"
          >
            <RotateCcw size={16} /> นำกลับมาเป็นงวดปัจจุบัน
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {results.map(([label, value]) => (
          <div key={label} className="bg-zinc-900/60 rounded-xl px-3 py-2">
            <div className="text-xs text-zinc-500">{label}</div>
            <div className="font-mono font-bold text-white text-lg">{value || "-"}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-xl px-3 py-2 border border-zinc-800/60">
            <div className="text-xs text-zinc-500">{m.label}</div>
            <div className={`font-mono font-bold text-base ${m.color}`}>{baht(m.value)}</div>
          </div>
        ))}
      </div>

      <div>
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-zinc-200"
        >
          <ChevronDown size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} /> รายละเอียดรายบุคคล
        </button>
        {open && (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-zinc-500 text-left">
                  <th className="py-2 pr-3 font-medium">ชื่อ</th>
                  <th className="py-2 pr-3 font-medium">หมายเลข</th>
                  <th className="py-2 pr-3 font-medium text-right">ยอด</th>
                  <th className="py-2 pr-3 font-medium text-center">ชำระแล้ว</th>
                  <th className="py-2 font-medium text-right">ถูกรางวัล</th>
                </tr>
              </thead>
              <tbody>
                {report.customers.map((c) => (
                  <tr key={c.name} className="border-t border-zinc-800/60">
                    <td className="py-2 pr-3 font-medium" style={{ color: c.color }}>{c.name}</td>
                    <td className="py-2 pr-3 font-mono text-zinc-400">{c.numbers}</td>
                    <td className="py-2 pr-3 font-mono text-right text-white">{baht(c.sum)}</td>
                    <td className="py-2 pr-3 text-center">{c.isPaid ? <Check size={16} className="inline text-emerald-400" aria-label="ชำระแล้ว" /> : <span className="text-zinc-600">-</span>}</td>
                    <td className="py-2 font-mono text-right text-yellow-400">{c.prize ? baht(c.prize) : "-"}</td>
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
  const history = useCustomStore(useRoundStore, (s: { history: Round[] }) => s.history);
  const currentOrders = useCustomStore(useMainStore, (s: { orders: Order[] }) => s.orders);
  const canReopen = (currentOrders?.length ?? 1) === 0;

  return (
    <main className="animate-fade-in max-w-7xl mx-auto w-full px-4 pt-12 pb-32">
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 bg-blue-500/10 text-blue-500 rounded-lg">
            <History size={24} />
          </div>
          <h1 className="text-4xl font-display font-bold bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">
            ประวัติงวดย้อนหลัง
          </h1>
        </div>
        <p className="text-zinc-500 text-lg ml-11">
          เก็บ {MAX_HISTORY} งวดล่าสุด ดูได้อย่างเดียว
          {history && history.length > 0 && !canReopen ? " · นำงวดเก่ากลับมาได้เมื่องวดปัจจุบันยังไม่มีรายการ" : ""}
        </p>
      </div>

      {history === undefined ? null : history.length === 0 ? (
        <div className="glass-card p-8 border-zinc-800/50 text-zinc-400">
          ยังไม่มีงวดที่ปิด เมื่อกด &quot;เริ่มงวดใหม่&quot; ที่หน้าแรก งวดปัจจุบันจะถูกเก็บไว้ที่นี่
        </div>
      ) : (
        <div className="space-y-6">
          {history.map((round) => (
            <RoundCard key={round.id} round={round} canReopen={canReopen} />
          ))}
        </div>
      )}
    </main>
  );
}
