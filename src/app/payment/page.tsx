"use client"
import { useClientStore } from "@/hooks/useClientStore";
import { useRewardnHPStore } from "@/hooks/useRewardStore";
import { useMainStore } from "@/hooks/useMainStore";
import { HPNumbersProps } from "@/types/rewards";
import { DrawResults, findWinningOrders, groupWinnersByName, totalPrize } from "@/domain/prize";
import { PAYOUT_RATES } from "@/domain/rates";
import { useEffect, useState } from "react";
import { CreditCard, Trophy, CheckCircle2, AlertTriangle, Hash, Share2, Printer, Eye } from "lucide-react";
import { CongratulationModal } from "@/components/payment/CongratulationModal";
import { PageHeader } from "@/components/ui/PageHeader";
import { toJpeg } from 'html-to-image';
import { useRef } from "react";

const WinningInput = ({ label, value, onChange, maxLength }: any) => {
  const [localValue, setLocalValue] = useState(value);

  // Sync local value when external value changes (e.g., initial load)
  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value;
    setLocalValue(newVal);
    onChange(newVal);
  };

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-ink-2 ml-1">{label}</label>
      <div className="relative">
        <input
          type="text"
          value={localValue}
          placeholder="00"
          maxLength={maxLength}
          className="w-full bg-surface border border-line rounded-xl px-4 py-3 text-lg font-mono font-bold text-ink focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all placeholder-ink-4"
          onChange={handleChange}
        />
        <Hash className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-4" size={18} />
      </div>
    </div>
  );
};

export default function PaymentPage() {
  const top2digit = useClientStore(useRewardnHPStore, (state: any) => state.topTwoDigit)
  const bot2digit = useClientStore(useRewardnHPStore, (state: any) => state.botTwoDigit)
  const top3digit = useClientStore(useRewardnHPStore, (state: any) => state.topThreeDigit)
  const bot3digit1 = useClientStore(useRewardnHPStore, (state: any) => state.botThreeDigit1)
  const bot3digit2 = useClientStore(useRewardnHPStore, (state: any) => state.botThreeDigit2)
  const orders = useClientStore(useMainStore, (state: any) => state.orders)
  const HPNumbers: HPNumbersProps = useClientStore(useRewardnHPStore, (state: any) => state.HPNumbers)

  const setRewardDigit = useRewardnHPStore((state) => state.setRewardDigit)

  const results: DrawResults = { top2digit, bot2digit, top3digit, bot3digit1, bot3digit2 }
  // Prize rules live in src/domain/prize.ts (see docs/audit/BUSINESS_LOGIC_MAP.md §5).
  // Payout rates are fixed (src/domain/rates.ts).
  const winOrders = findWinningOrders(orders, results, PAYOUT_RATES, HPNumbers)
  const totalReward = totalPrize(winOrders)

  // Grouped by customer name for the winners table and the congratulation slip
  const groupedWinners = groupWinnersByName(winOrders)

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
        backgroundColor: '#ae0001',
        pixelRatio: 3,
        canvasWidth: 760,
        style: {
          margin: '0',
          width: '760px',
        }
      });

      const blob = await (await fetch(dataUrl)).blob();
      const fileName = `reward-congrats-${selectedUser?.name}-${Date.now()}.jpeg`;
      const file = new File([blob], fileName, { type: 'image/jpeg' });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `ยินดีกับคุณ ${selectedUser?.name}!`,
          text: `ขอแสดงความยินดีกับคุณ ${selectedUser?.name} ที่ถูกรางวัลค่ะ!`
        });
      } else {
        const link = document.createElement('a');
        link.download = fileName; link.href = dataUrl; link.click();
      }
    } catch (err) {
      console.error('Reward sharing failed', err);
    } finally {
      setIsSharingReward(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader icon={CheckCircle2} title="ตรวจสอบและคำนวณผลรางวัล" subtitle="กรอกผลรางวัลเพื่อดูผู้ถูกรางวัลและยอดที่ต้องจ่าย" />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[320px_1fr] lg:gap-8">
        {/* Left: Input Form */}
        <aside className="glass-card p-6 border-line/50 space-y-6 lg:sticky lg:top-20">
          <div className="flex items-center gap-2 text-ink-2 text-sm font-semibold mb-2">
            <Trophy size={16} /> ผลรางวัลประจำงวด
          </div>

          <div className="grid grid-cols-2 gap-4">
            <WinningInput label="2 ตัว บน" value={top2digit} onChange={(val: string) => setRewardDigit(val, "top2digit")} maxLength={2} />
            <WinningInput label="2 ตัว ล่าง" value={bot2digit} onChange={(val: string) => setRewardDigit(val, "bot2digit")} maxLength={2} />
          </div>

          <WinningInput label="3 ตัว บน" value={top3digit} onChange={(val: string) => setRewardDigit(val, "top3digit")} maxLength={3} />

          <div className="grid grid-cols-2 gap-4">
            <WinningInput label="3 ตัว ล่าง (1)" value={bot3digit1} onChange={(val: string) => setRewardDigit(val, "bot3digit1")} maxLength={3} />
            <WinningInput label="3 ตัว ล่าง (2)" value={bot3digit2} onChange={(val: string) => setRewardDigit(val, "bot3digit2")} maxLength={3} />
          </div>

          <div className="p-4 bg-accent/5 rounded-xl border border-accent/10 mt-4">
            <p className="text-xs text-accent leading-relaxed">
              * ระบบจะคำนวณหาผู้โชคดีจากตารางการซื้อขายโดยอัตโนมัติ พร้อมหักส่วนลดเลขอั้น (ถ้ามี)
            </p>
          </div>
        </aside>

        {/* Right: Results Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between mb-4 px-2">
            <h3 className="text-xl font-display font-semibold text-ink">
              รายชื่อผู้ถูกรางวัล <span className="text-ink-3 text-base font-normal ml-2">({winOrders?.length || 0})</span>
            </h3>
            <div className="flex items-center gap-2 px-4 py-2 bg-success/10 rounded-xl border border-success/20">
              <span className="text-xs text-success font-bold">ยอดจ่ายรวม</span>
              <span className="text-xl font-mono font-bold text-success">{totalReward.toLocaleString('th-TH')}</span>
            </div>
          </div>

          <div className="glass-card border-line/50 overflow-hidden">
            <div className="overflow-x-auto min-w-full">
              <div className="min-w-[600px]">
                <div className="grid grid-cols-[1.5fr_2fr_1.2fr_0.8fr] bg-surface/50 p-4 border-b border-line">
                  {["ชื่อลูกค้า", "หมายเลขที่ถูก", "ยอดจ่ายรางวัล", ""].map((h, i) => (
                    <div key={i} className="text-xs font-bold text-ink-3 text-center first:text-left first:px-2">
                      {h}
                    </div>
                  ))}
                </div>

                <div className="divide-y divide-line/50">
                  {groupedWinners && groupedWinners.length > 0 ? (
                    groupedWinners.map((el: any) => (
                      <div key={el.name} className="grid grid-cols-[1.5fr_2fr_1.2fr_0.8fr] items-center p-5 hover:bg-surface-2/20 transition-all border-l-4 border-transparent hover:border-success/30 group">
                        <div className="px-2">
                          <div className="text-sm font-bold text-ink group-hover:text-success transition-colors">{el.name}</div>
                          <div className="text-xs text-ink-3 mt-0.5">
                            ถูกทั้งหมด {el.details.length} รายการ
                          </div>
                        </div>

                        <div className="flex flex-wrap justify-center gap-1.5 px-4">
                          {el.number.split(" ").map((num: string, idx: number) => (
                            <span key={idx} className="px-3 py-1 bg-accent/10 text-accent text-sm font-mono font-bold rounded-lg border border-accent/20 shadow-sm">
                              {num}
                            </span>
                          ))}
                        </div>

                        <div className="text-lg font-bold text-center text-success drop-shadow-sm">
                          {el.rewardPrice?.toLocaleString('th-TH')}
                        </div>

                        <div className="flex justify-end pr-4">
                          <button
                            onClick={() => openReward(el)}
                            className="flex h-11 w-11 items-center justify-center bg-warning/10 text-warning hover:bg-warning/20 rounded-xl transition-all active:scale-90 group/btn"
                            title="แชร์ความยินดี"
                            aria-label={`แชร์ความยินดีกับ ${el.name}`}
                          >
                            <Trophy size={18} className="group-hover/btn:rotate-12 transition-transform" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : orders === undefined ? null : (
                    <div className="py-32 flex flex-col items-center justify-center text-ink-3 gap-4 opacity-40">
                      <Trophy size={60} />
                      <p className="text-lg font-medium">ยังไม่มีข้อมูลผู้ถูกรางวัลในขณะนี้</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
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
