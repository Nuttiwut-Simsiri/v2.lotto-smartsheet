"use client"
import React from 'react';
import { Search, Edit2, Check, X as CloseIcon } from 'lucide-react';
import UserOrdersConfig from '@/components/payment/UserOrdersConfig';
import { IconButton } from '@/components/ui/Button';
import { useMainStore } from '@/hooks/useMainStore';
import { useClientStore } from '@/hooks/useClientStore';

export const CustomerSidebar = () => {
    const uniqOrder = useClientStore(useMainStore, (state: any) => state.uniqOrder)
    const filterKeyword = useClientStore(useMainStore, (state: any) => state.filterKeyword)
    const changeKeyword = useMainStore((state) => state.changeKeyword)
    const updateCustomerName = useMainStore((state) => state.updateCustomerName);

    const [editingName, setEditingName] = React.useState<string | null>(null);
    const [newNameValue, setNewNameValue] = React.useState("");

    const startEditing = (id: string, name: string) => {
        setEditingName(id);
        setNewNameValue(name);
    }

    const handleSaveName = (oldName: string, color?: string) => {
        updateCustomerName(oldName, newNameValue, color);
        setEditingName(null);
    }

    return (
        <aside className="space-y-4 lg:sticky lg:top-20 lg:space-y-6">
            <div className="glass-card p-4 lg:p-5">
                <div className="space-y-2">
                    <label htmlFor="customer-filter" className="flex items-center gap-2 text-sm font-semibold text-ink-2">
                        <Search size={16} aria-hidden /> กรองตามรายชื่อ
                    </label>
                    <div>
                        <select
                            id="customer-filter"
                            className="w-full min-h-11 bg-surface-2 border border-line rounded-xl px-4 py-2.5 text-base focus:border-accent focus:ring-1 focus:ring-accent outline-none transition-all cursor-pointer text-ink"
                            value={filterKeyword}
                            onChange={(ev) => changeKeyword(ev.target.value)}
                        >
                            <option value="ทั้งหมด">ทั้งหมดทุกรายชื่อ</option>
                            {uniqOrder?.map((el: any) => (
                                <option key={el.name} value={el.name}>{el.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>

            <div className="space-y-3">
                <h2 className="text-sm font-semibold text-ink-2 ml-1">รายชื่อลูกค้า</h2>
                <div className="space-y-2">
                    {uniqOrder?.map((el: any) => {
                        const customerColor = el.color;
                        const uniqueKey = `${el.name}-${el.color}`;
                        const isEditing = editingName === uniqueKey;

                        return (
                            <div key={uniqueKey} className="glass-card py-1.5 pl-4 pr-2 flex items-center justify-between group hover:border-accent/30 transition-colors">
                                <div className="flex items-center gap-3 overflow-hidden flex-1">
                                    <div
                                        className="w-3 h-3 rounded-full shrink-0 bg-customer"
                                        style={{ "--customer": customerColor } as React.CSSProperties}
                                        aria-hidden
                                    />
                                    {isEditing ? (
                                        <div className="flex items-center gap-2 flex-1">
                                            <input
                                                autoFocus
                                                aria-label={`ชื่อใหม่ของ ${el.name}`}
                                                className="bg-surface border border-line-strong rounded-lg px-2 py-1 text-sm font-bold text-ink outline-none focus:border-accent w-full"
                                                value={newNameValue}
                                                onChange={(e) => setNewNameValue(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter') handleSaveName(el.name, el.color);
                                                    if (e.key === 'Escape') setEditingName(null);
                                                }}
                                            />
                                            <IconButton aria-label="บันทึกชื่อ" onClick={() => handleSaveName(el.name, el.color)} className="text-success">
                                                <Check size={18} />
                                            </IconButton>
                                            <IconButton aria-label="ยกเลิกการแก้ชื่อ" onClick={() => setEditingName(null)}>
                                                <CloseIcon size={18} />
                                            </IconButton>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 overflow-hidden">
                                            <button
                                                type="button"
                                                className="min-h-11 font-bold truncate text-left hover:underline text-customer"
                                                style={{ "--customer": customerColor } as React.CSSProperties}
                                                onClick={() => changeKeyword(el.name)}
                                                aria-label={`แสดงเฉพาะรายการของ ${el.name}`}
                                            >
                                                {el.name}
                                            </button>
                                            <IconButton
                                                aria-label={`เปลี่ยนชื่อ ${el.name}`}
                                                onClick={() => startEditing(uniqueKey, el.name)}
                                                className="lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100 hover:text-accent"
                                            >
                                                <Edit2 size={16} />
                                            </IconButton>
                                        </div>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <UserOrdersConfig username={el.name} hColor={customerColor} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </aside>
    );
};
