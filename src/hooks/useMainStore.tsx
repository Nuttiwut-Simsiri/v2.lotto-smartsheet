import { create } from 'zustand'
import { persist } from "zustand/middleware";
import { Order, SummaryOrder, NewOrder } from '../types/order';
import { nanoid } from 'nanoid'
import { stringToColor } from '@/utils/colors';
import { calculatePreviewOrders } from '@/utils/lotteryUtils';
import {
    customerColor,
    customerName,
    customersOf,
    mergePaidMarks,
    normalizeOrders,
    summarizeOrders,
} from '@/domain/orders';
import { validateAmounts, validateNewOrder, type Amounts } from '@/domain/entry';

// Cloud sync lives in src/sync/cloudSync.ts: it watches this store and saves
// changes, so actions here only change local state.

interface OrderState {
    // State
    orders: Order[];
    newOrders: NewOrder;
    previewOrder: Order[];
    previewOrderForUser: Order[];
    uniqOrder: Order[];
    isloaded: boolean;
    filterKeyword: string;
    summaryOrders: SummaryOrder[];
    /** Names of customers marked as paid (a customer is identified by name). */
    paidCustomers: string[];
    total: number;
    currentAmount: number;
    /** Set by src/sync/cloudSync.ts */
    isSyncing: boolean;
    /** Set by src/sync/cloudSync.ts */
    lastSynced: number | null;

    // Actions: Configuration & General
    changeKeyword: (newKeyword: string) => void;
    setSummaryOrders: (newObj: SummaryOrder[]) => void;

    // Actions: Order Management
    addOrder: () => void;
    addOrderForUser: () => void;
    /** Deletes one order; returns what restoreOrders() needs to undo it (null if not found). */
    removeOrder: (id: string) => RemovedOrders | null;
    /** Deletes all of one customer's orders; returns what restoreOrders() needs to undo it. */
    removeCustomerOrders: (name: string) => RemovedOrders | null;
    /** Puts deleted orders back (undo), with the customer's paid mark if the delete dropped it. */
    restoreOrders: (removed: RemovedOrders) => void;
    /**
     * Changes the amounts of one order in place. Refused (returns false) when
     * validateAmounts() finds a problem, unless `trusted` (used by undo to put
     * back the previous amounts).
     */
    updateOrderAmounts: (id: string, amounts: Amounts, trusted?: boolean) => boolean;
    editOrder: (newData: Partial<Order>, index: number) => void;
    editNewOrder: (newData: Partial<NewOrder>) => void;

    // Actions: Customer Management
    updateCustomerName: (oldName: string, newName: string, color?: string) => void;
    changeColor: (newData: Partial<Order>, name: string) => void;
    refreshColor: () => void;

    // Actions: Payment & Summary
    onPaidOrder: (checked: boolean, id: string) => void;
    /** Marks a customer (by name) as paid or not paid. */
    setCustomerPaid: (name: string, paid: boolean) => void;
    summarize: () => void;

    // Actions: Preview
    makePreviewOrder: (OrderType: string, timestamp: number, defaultColor: string) => void;
    makePreviewOrderForUser: (OrderType: string, timestamp: number, defaultColor: string) => void;
    clearPreviewOrder: () => void;

    // Staging Actions for Keypad
    stagedOrders: Order[];
    stageCurrentOrder: () => void;
    removeStagedOrder: (id: string) => void;
    clearStagedOrders: () => void;
    commitStagedOrders: () => void;
}

export const useMainStore = create<OrderState>()(
    persist(
        (set, get) => ({
            // --- Initial State ---
            orders: [],
            uniqOrder: [],
            stagedOrders: [],
            newOrders: {
                id: nanoid(),
                tm: Date.now(),
                name: "Luffy",
                number: "123",
                price: 10,
                setType: "",
                color: "#fefefe"
            },
            filterKeyword: "ทั้งหมด",
            previewOrder: [],
            previewOrderForUser: [],
            summaryOrders: [],
            paidCustomers: [],
            total: 0,
            currentAmount: 0,
            isloaded: false,
            isSyncing: false,
            lastSynced: null,

            // --- Configuration Actions ---
            changeKeyword: (newKeyword: string) => set({ filterKeyword: newKeyword }),
            setSummaryOrders: (newObj: SummaryOrder[]) => set({ summaryOrders: newObj }),

            // --- Order Management Actions ---
            addOrder: () => {
                setOrders(set, [...get().orders, ...get().previewOrder]);
                get().summarize();
            },

            addOrderForUser: () => {
                // B1/B2/B3/B7: refuse an order the form shows as invalid
                if (validateNewOrder(get().newOrders) || get().previewOrderForUser.length === 0) return;
                setOrders(set, [...get().orders, ...get().previewOrderForUser]);

                get().summarize();
                set({
                    previewOrderForUser: [],
                    newOrders: { ...get().newOrders, number: "" }
                });
            },

            removeOrder: (id: string) => {
                const removed = get().orders.find(el => el.id === id);
                if (!removed) return null;
                const wasPaid = get().paidCustomers.includes(removed.name);
                const at = get().orders.indexOf(removed);
                setOrders(set, get().orders.filter(el => el.id !== id));
                get().summarize();
                return { orders: [removed], at, paidNames: wasPaid ? [removed.name] : [] };
            },

            removeCustomerOrders: (name: string) => {
                const orders = get().orders;
                const at = orders.findIndex(el => el.name === name);
                if (at < 0) return null;
                // a customer's orders are next to each other (normalizeOrders groups them)
                const removed = orders.filter(el => el.name === name);
                const wasPaid = get().paidCustomers.includes(name);
                setOrders(set, orders.filter(el => el.name !== name));
                get().summarize();
                return { orders: removed, at, paidNames: wasPaid ? [name] : [] };
            },

            restoreOrders: ({ orders: back, at, paidNames }: RemovedOrders) => {
                if (back.length === 0) return;
                const current = get().orders;
                // a paid mark is dropped when a customer's last order goes; put it back
                const dropped = paidNames.filter(name => !current.some(o => o.name === name));
                if (dropped.length) set({ paidCustomers: [...get().paidCustomers, ...dropped] });
                // back where it was, so rows entered together keep their order
                const index = Math.min(Math.max(at, 0), current.length);
                setOrders(set, [...current.slice(0, index), ...back, ...current.slice(index)]);
                get().summarize();
            },

            updateOrderAmounts: (id: string, amounts: Amounts, trusted = false) => {
                const order = get().orders.find(el => el.id === id);
                if (!order) return false;
                const next = { top: amounts.top, tod: amounts.tod, bot: amounts.bot };
                if (!trusted && validateAmounts(order.number, next, order)) return false;
                setOrders(set, get().orders.map(el => (el.id === id ? { ...el, ...next } : el)));
                get().summarize();
                return true;
            },

            editOrder: (newData: Partial<Order>, index: number) => {
                const temp = [...get().orders];
                if (temp[index]) {
                    temp[index] = { ...temp[index], ...newData };
                    setOrders(set, temp);
                    get().summarize();
                    }
            },

            editNewOrder: (newData: Partial<NewOrder>) => {
                const tm = Date.now();
                set((state) => ({
                    newOrders: { ...state.newOrders, ...newData, tm },
                }));

                const updated = get().newOrders;
                get().makePreviewOrder(updated.setType, tm, updated.color);
                get().makePreviewOrderForUser(updated.setType, tm, updated.color);
            },

            // --- Customer Management Actions ---
            // A customer is identified by name (owner's decision, 2026-12-16), so
            // `color` is ignored. Renaming onto an existing name merges the two
            // customers; the result keeps that customer's colour and is paid
            // only if both were paid.
            updateCustomerName: (oldName: string, newName: string, _color?: string) => {
                const from = customerName(oldName);
                const to = newName?.trim();
                if (!to || from === to) return;

                const orders = get().orders;
                const targetColor = customerColor(orders, to);
                const renamed = orders.map(order =>
                    order.name === from ? { ...order, name: to, color: targetColor ?? order.color } : order
                );
                const paid = get().paidCustomers;
                const existsAlready = orders.some(o => o.name === to);
                const paidCustomers = mergePaidMarks([
                    ...orders.map(o => o.name).filter(n => n !== from && n !== to).map(n => ({ name: n, isPaid: paid.includes(n) })),
                    { name: to, isPaid: paid.includes(from) },
                    ...(existsAlready ? [{ name: to, isPaid: paid.includes(to) }] : []),
                ]);
                const summaryOrders = get().summaryOrders.map(s => s.name === from && !existsAlready ? { ...s, name: to } : s);

                set({
                    summaryOrders,
                    paidCustomers,
                    filterKeyword: get().filterKeyword === from ? to : get().filterKeyword
                });
                setOrders(set, renamed);
                get().summarize();
            },

            changeColor: (newData: Partial<Order>, name: string) => {
                setOrders(set, get().orders.map(order =>
                    order.name === name ? { ...order, ...newData } : order
                ));
                get().summarize();
            },

            refreshColor: () => {
                const name = get().newOrders.name;
                const tm = Date.now();
                const newColor = stringToColor(name, tm);
                get().editNewOrder({ color: newColor, tm });
            },

            // --- Payment & Summary Actions ---
            onPaidOrder: (checked: boolean, id: string) => {
                const customer = get().summaryOrders.find(order => order.id === id);
                if (!customer) return;
                get().setCustomerPaid(customer.name, checked);
            },

            setCustomerPaid: (name: string, paid: boolean) => {
                if (!get().orders.some(o => o.name === name)) return;
                const others = get().paidCustomers.filter(n => n !== name);
                set({ paidCustomers: paid ? [...others, name] : others });
                get().summarize();
            },

            summarize: () => {
                const result = summarizeOrders(get().orders, get().paidCustomers, get().summaryOrders);
                set({
                    orders: result.orders,
                    // the customer list always follows the orders (it used to be
                    // missing after loading saved data until the next edit)
                    uniqOrder: customersOf(result.orders),
                    summaryOrders: result.summaryOrders,
                    paidCustomers: result.paidCustomers,
                    total: result.total,
                    currentAmount: result.currentAmount
                });
            },

            // --- Preview Actions ---
            makePreviewOrder: (OrderType: string, timestamp: number, defaultColor: string = "#fefefe") => {
                const color = customerColor(get().orders, get().newOrders.name) ?? defaultColor;
                const previews = calculatePreviewOrders(get().newOrders, timestamp, color);
                set({ previewOrder: previews });
            },

            makePreviewOrderForUser: (OrderType: string, timestamp: number, defaultColor: string = "#fefefe") => {
                const color = customerColor(get().orders, get().newOrders.name) ?? defaultColor;
                const previews = calculatePreviewOrders(get().newOrders, timestamp, color);
                set({ previewOrderForUser: previews });
            },

            clearPreviewOrder: () => set({ previewOrderForUser: [] }),

            // --- Staging Actions ---
            stageCurrentOrder: () => {
                const currentPreview = get().previewOrder;
                // B1/B2/B3/B7: refuse an order the form shows as invalid
                if (currentPreview.length === 0 || validateNewOrder(get().newOrders)) return;

                set(state => ({
                    stagedOrders: [...state.stagedOrders, ...currentPreview],
                    previewOrder: [],
                    newOrders: { ...state.newOrders, number: "" }
                }));
            },

            removeStagedOrder: (id: string) => {
                set(state => ({
                    stagedOrders: state.stagedOrders.filter(o => o.id !== id)
                }));
            },

            clearStagedOrders: () => set({ stagedOrders: [] }),

            commitStagedOrders: () => {
                const staged = get().stagedOrders;
                if (staged.length === 0) return;

                setOrders(set, [...get().orders, ...staged]);
                set({ stagedOrders: [] });

                get().summarize();
            },
        }),
        {
            name: "mainStore",
            version: 1,
            migrate: (persisted, version) => migrateMainStore(persisted, version) as unknown as OrderState,
            onRehydrateStorage: () => (state) => state?.summarize(),
            // Sync flags describe this page session only
            partialize: ({ isSyncing: _isSyncing, isloaded: _isloaded, ...rest }) => rest,
        }
    )
);

type SetState = (partial: Partial<OrderState>) => void;

/** What removeOrder() took out, for undo. */
export interface RemovedOrders {
    orders: Order[];
    /** Position the orders had in the list. */
    at: number;
    /** Customers that were marked paid when their order was deleted. */
    paidNames: string[];
}

/** Replaces the order list with its normalized form and refreshes the customer list. */
function setOrders(set: SetState, orders: Order[]) {
    const normalized = normalizeOrders(orders);
    set({ orders: normalized, uniqOrder: customersOf(normalized) });
}

/**
 * Upgrades state saved in the browser by an older version.
 * v0 → v1: customers become name-only (one name = one customer), empty names
 * become "ไม่ระบุชื่อ", NaN amounts become 0, and paid marks move from summary
 * rows to `paidCustomers` (a merged customer is paid only if every part was).
 * Totals are recomputed by summarize() after rehydration.
 */
export function migrateMainStore(persisted: unknown, version: number): Partial<OrderState> {
    const state = (persisted ?? {}) as Partial<OrderState>;
    if (version >= 1) return state;
    const orders = normalizeOrders(Array.isArray(state.orders) ? state.orders : []);
    const stagedOrders = Array.isArray(state.stagedOrders) ? state.stagedOrders : [];
    const summaryOrders = Array.isArray(state.summaryOrders) ? state.summaryOrders : [];
    return {
        ...state,
        orders,
        uniqOrder: customersOf(orders),
        stagedOrders,
        summaryOrders,
        paidCustomers: mergePaidMarks(summaryOrders.map(s => ({ name: s.name, isPaid: !!s.isPaid }))),
    };
}
