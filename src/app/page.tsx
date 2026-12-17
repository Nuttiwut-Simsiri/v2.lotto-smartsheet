import React from 'react';
import { ClipboardList } from 'lucide-react';
import EntrySheet from "@/components/entry/EntrySheet";
import { CustomerList } from '@/components/customers/CustomerList';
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

      <CustomerList />
    </div>
  );
}
