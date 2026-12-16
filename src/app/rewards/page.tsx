import RewardsTable from "@/components/settings/RewardTable";
import HalfPayTable from "@/components/settings/HalfPayTable";
import { Trophy, ShieldAlert } from 'lucide-react';
import { PageHeader } from "@/components/ui/PageHeader";

export default function RewardsPage() {
  return (
    <div className="animate-fade-in">
      <PageHeader icon={Trophy} title="อัตราจ่ายและเลขอั้น" subtitle="อัตราจ่ายคงที่ และเลขที่จ่ายครึ่งของงวดนี้" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="space-y-6">
          <div className="flex items-center gap-2 text-ink-2 text-sm font-semibold ml-1">
            <Trophy size={16} /> อัตราการจ่ายรางวัล
          </div>
          <div className="glass-card p-6 border-line/50">
            <RewardsTable />
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-2 text-danger text-sm font-semibold ml-1">
            <ShieldAlert size={16} /> เลขอั้น / จ่ายครึ่ง
          </div>
          <div className="glass-card p-6 border-line/50">
            <HalfPayTable />
          </div>
        </div>
      </div>
    </div>
  )
}
