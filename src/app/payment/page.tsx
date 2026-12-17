"use client"
import Link from "next/link";
import React, { useMemo, useRef, useState } from "react";
import { toJpeg } from 'html-to-image';
import { dataUrlToBlob, downloadBlob } from '@/utils/dataUrl';
import { CheckCircle2, Percent, Share2, Trophy } from "lucide-react";
import { useClientStore } from "@/hooks/useClientStore";
import { useRewardnHPStore } from "@/hooks/useRewardStore";
import { useMainStore } from "@/hooks/useMainStore";
import { HPNumbersProps } from "@/types/rewards";
import { DrawResults, findWinningOrders, groupWinnersByName, totalPrize, type WinnerGroup } from "@/domain/prize";
import { PAYOUT_RATES } from "@/domain/rates";
import { halfPayPreview } from "@/domain/halfPay";
import { hasAnyResult } from "@/domain/results";
import { CongratulationModal } from "@/components/payment/CongratulationModal";
import { CONGRATS_PAGE } from "@/components/payment/congratsTier";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ResultsEntry } from "@/components/results/ResultsEntry";

/** " (บน) 10 (โต๊ด) 10" → "บน 10 · โต๊ด 10" */
const amountsText = (label: string) =>
  [...label.matchAll(/\((.+?)\)\s*(\d+)/g)].map(([, type, amount]) => `${type} ${Number(amount).toLocaleString()}`).join(" · ");

export default function PaymentPage() {
  const top2digit = useClientStore(useRewardnHPStore, (state: any) => state.topTwoDigit)
  const bot2digit = useClientStore(useRewardnHPStore, (state: any) => state.botTwoDigit)
  const top3digit = useClientStore(useRewardnHPStore, (state: any) => state.topThreeDigit)
  const bot3digit1 = useClientStore(useRewardnHPStore, (state: any) => state.botThreeDigit1)
  const bot3digit2 = useClientStore(useRewardnHPStore, (state: any) => state.botThreeDigit2)
  const orders = useClientStore(useMainStore, (state: any) => state.orders)
  const HPNumbers: HPNumbersProps = useClientStore(useRewardnHPStore, (state: any) => state.HPNumbers)

  const results: DrawResults = { top2digit, bot2digit, top3digit, bot3digit1, bot3digit2 }
  // Prize rules live in src/domain/prize.ts (see docs/audit/BUSINESS_LOGIC_MAP.md §5).
  // Payout rates are fixed (src/domain/rates.ts).
  const winOrders = findWinningOrders(orders, results, PAYOUT_RATES, HPNumbers)
  const totalReward = totalPrize(winOrders)

  // Grouped by customer name for the winner cards and the congratulation slip
  const groupedWinners = groupWinnersByName(winOrders)
  const halfPay = useMemo(() => halfPayPreview(HPNumbers?.threeDigit?.[1] ?? "", HPNumbers?.twoDigit?.[1] ?? ""), [HPNumbers])

  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isSharingReward, setIsSharingReward] = useState(false);
  const rewardModalRef = useRef<HTMLDialogElement>(null);
  const rewardShareRef = useRef<HTMLDivElement>(null);

  const openReward = (user: any) => {
    setSelectedUser(user);
    rewardModalRef.current?.showModal();
  }

  const handleShareReward = async () => {
    if (!rewardShareRef.current || isSharingReward) return;
    setIsSharingReward(true);
    try {
      const dataUrl = await toJpeg(rewardShareRef.current, {
        cacheBust: true,
        backgroundColor: CONGRATS_PAGE.background,
        // 95% looks the same and keeps the file small enough to send quickly (100% made 4–5 MB)
        quality: 0.95,
        pixelRatio: 3,
        canvasWidth: 760,
        style: {
          margin: '0',
          width: '760px',
        }
      });

      const blob = dataUrlToBlob(dataUrl);
      const fileName = `reward-congrats-${selectedUser?.name}-${Date.now()}.jpeg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `ยินดีกับคุณ ${selectedUser?.name}!`,
          text: `ขอแสดงความยินดีกับคุณ ${selectedUser?.name} ที่ถูกรางวัลค่ะ!`
        });
      } else {
        downloadBlob(blob, fileName);
      }
    } catch (err) {
      console.error('Reward sharing failed', err);
    } finally {
      setIsSharingReward(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader icon={CheckCircle2} title="ตรวจรางวัล" subtitle="กรอกผลรางวัลเพื่อดูผู้ถูกรางวัลและยอดที่ต้องจ่าย" />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-8">
        {/* Results */}
        <section aria-labelledby="results-title" className="space-y-3 lg:sticky lg:top-20">
          <h2 id="results-title" className="flex items-center gap-2 px-1 text-sm font-semibold text-ink-2">
            <Trophy size={16} aria-hidden /> ผลรางวัลงวดนี้
          </h2>
          <ResultsEntry />
          <HalfPayNote listed={halfPay.listed} />
        </section>

        {/* Winners */}
        <section aria-labelledby="winners-title" className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3 px-1">
            <h2 id="winners-title" className="text-xl font-display font-semibold text-ink">
              ผู้ถูกรางวัล{" "}
              <span className="ml-1 text-base font-normal text-ink-3">
                {groupedWinners.length} คน · {winOrders.length} รายการ
              </span>
            </h2>
            <div className="flex items-baseline gap-2 rounded-xl border border-success/20 bg-success/10 px-4 py-2">
              <span className="text-xs font-bold text-success">ยอดจ่ายรวม</span>
              <span className="font-mono text-xl font-bold text-success">{totalReward.toLocaleString('th-TH')}</span>
              <span className="text-xs font-bold text-success">บาท</span>
            </div>
          </div>

          {orders === undefined ? null : groupedWinners.length > 0 ? (
            <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
              {groupedWinners.map((group) => (
                <WinnerCard key={group.name} group={group} onShare={() => openReward(group)} />
              ))}
            </div>
          ) : (
            <div className="glass-card">
              {hasAnyResult(results) ? (
                <EmptyState icon={Trophy} title="งวดนี้ไม่มีผู้ถูกรางวัล">ไม่มีรายการที่ตรงกับผลรางวัลที่กรอก</EmptyState>
              ) : (
                <EmptyState icon={Trophy} title="ยังไม่ได้กรอกผลรางวัล">แตะตัวเลขบนกระดานผลรางวัลเพื่อเริ่มกรอก</EmptyState>
              )}
            </div>
          )}
        </section>
      </div>

      <CongratulationModal
        modalRef={rewardModalRef}
        shareRef={rewardShareRef}
        selectedUser={selectedUser}
        isSharing={isSharingReward}
        onShare={handleShareReward}
      />
    </div>
  )
}

function WinnerCard({ group, onShare }: { group: WinnerGroup; onShare: () => void }) {
  const color = group.details[0]?.color
  return (
    <section aria-label={`ผู้ถูกรางวัล ${group.name}`} className="glass-card overflow-hidden" style={{ "--customer": color } as React.CSSProperties}>
      <header className="customer-head flex items-center gap-2 border-b border-line bg-surface-2/50 px-4 py-2.5">
        <span aria-hidden className="h-3 w-3 shrink-0 rounded-full bg-customer" />
        <h3 className="min-w-0 flex-1 truncate font-bold text-customer">{group.name}</h3>
        <span className="shrink-0 font-mono text-lg font-bold text-success">{group.rewardPrice.toLocaleString('th-TH')}</span>
        <span className="shrink-0 text-sm font-semibold text-success">บาท</span>
      </header>
      <ul className="divide-y divide-line">
        {group.details.map((d) => (
          <li key={d.id} className="flex items-center gap-3 px-4 py-2.5">
            <span className="w-12 shrink-0 font-mono text-lg font-bold text-accent">{d.number}</span>
            <span className="min-w-0 flex-1 text-sm text-ink-2">
              {amountsText(d.buyAmountLabel)}
              {d.halfPayRate && <span className="ml-2 inline-flex rounded-full bg-warning/10 px-2 py-0.5 text-xs font-semibold text-warning">จ่ายครึ่ง</span>}
            </span>
            <span className="shrink-0 font-mono font-semibold text-ink">{d.rewardPrice.toLocaleString('th-TH')}</span>
          </li>
        ))}
      </ul>
      <div className="border-t border-line p-2">
        <Button variant="ghost" className="w-full text-warning hover:text-warning" onClick={onShare}>
          <Share2 size={18} aria-hidden /> แชร์ความยินดี
        </Button>
      </div>
    </section>
  )
}

/** Which numbers pay half this round, with a link to where they are set. */
function HalfPayNote({ listed }: { listed: string[] }) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2/50 p-3 text-sm text-ink-2">
      {listed.length > 0 ? (
        <p>
          <span className="font-semibold text-warning">เลขจ่ายครึ่ง:</span>{" "}
          <span className="font-mono font-semibold text-ink">{listed.join(" ")}</span>{" "}
          รวมเลขกลับของแต่ละตัว จ่ายครึ่งของอัตราปกติ
        </p>
      ) : (
        <p>งวดนี้ไม่มีเลขจ่ายครึ่ง</p>
      )}
      <Link href="/rewards" className="mt-1 inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:underline">
        <Percent size={14} aria-hidden /> ดูหรือแก้ที่หน้าอัตราจ่าย
      </Link>
    </div>
  )
}
