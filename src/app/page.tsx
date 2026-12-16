import React from 'react';
import { ClipboardList } from 'lucide-react';
import EntrySheet from "@/components/entry/EntrySheet";
import { CustomerSidebar } from '@/components/layout/CustomerSidebar';
import { OrderTable } from '@/components/common/OrderTable';
import { NewRoundButton } from '@/components/common/NewRoundButton';
import { PageHeader } from '@/components/ui/PageHeader';
import { RoundTotals } from '@/components/common/RoundTotals';

export default function Home() {
  return (
    <div className="animate-fade-in">
      <PageHeader
        icon={ClipboardList}
        title="ตารางจัดการการซื้อขาย"
        subtitle="บันทึกรายการซื้อของลูกค้าในงวดนี้"
        actions={
          <>
            <NewRoundButton />
            <EntrySheet />
          </>
        }
      />

      <div className="mb-6">
        <RoundTotals />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[280px_1fr] lg:gap-8">
        <CustomerSidebar />
        <OrderTable />
      </div>
    </div>
  );
}
