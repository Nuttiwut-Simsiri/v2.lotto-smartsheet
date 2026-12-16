// @ts-nocheck
// VERBATIM copy of the order arrangement in addOrder (lines 101-111) and of
// summarize (lines 247-313) from src/hooks/useMainStore.tsx at commit b9ca85d,
// wrapped in functions: `get().x` became parameters and `set(...)` became a
// return value; nothing else changed. Frozen reference for
// src/domain/orders.test.ts. Do not edit or "fix" it.
import { nanoid } from "nanoid";
import { consolidateOrders } from "@/utils/lotteryUtils";

export function legacyArrange(combined) {
                const consolidated = consolidateOrders(combined);
                const uniqUsers = [...new Map(consolidated.map(item => [`${item.name}-${item.color}`, item])).values()].filter(el => el.name);

                return {
                    orders: consolidated
                        .sort((a, b) => a.tm - b.tm)
                        .sort((a, b) => {
                            const indexA = uniqUsers.findIndex(el => el.name === a.name);
                            const indexB = uniqUsers.findIndex(el => el.name === b.name);
                            return indexA - indexB;
                        }),
                    uniqOrder: uniqUsers
                };
}

export function legacySummarize(currentOrders, prevSummary) {
                if (currentOrders.length === 0) {
                    return { orders: currentOrders, summaryOrders: [], total: 0, currentAmount: 0 };
                }

                const groups = new Map<string, Order[]>();

                for (const order of currentOrders) {
                    const key = `${order.name}-${order.color}`;
                    let group = groups.get(key);
                    if (!group) {
                        group = [];
                        groups.set(key, group);
                    }
                    group.push(order);
                }

                let total = 0;
                let currentAmount = 0;
                const newSummary: SummaryOrder[] = [];

                groups.forEach((group, key) => {
                    const first = group[0];
                    if (!first.name) return;

                    const existing = prevSummary.find(s => s.name === first.name && (s as any).color === first.color);

                    let top = 0, tod = 0, bot = 0;
                    for (const o of group) {
                        top += (o.top || 0);
                        tod += (o.tod || 0);
                        bot += (o.bot || 0);
                    }

                    const sum = top + tod + bot;
                    const isPaid = existing ? existing.isPaid : false;

                    total += sum;
                    if (isPaid) currentAmount += sum;

                    newSummary.push({
                        id: existing ? existing.id : nanoid(),
                        name: first.name,
                        color: first.color,
                        number: group.map(o => o.number).join(" "),
                        top,
                        tod,
                        bot,
                        sum,
                        isPaid
                    } as any);
                });

                const finalOrders = currentOrders.map((order, index) => {
                    const key = `${order.name}-${order.color}`;
                    const group = groups.get(key)!;
                    const isLastInGroup = group[group.length - 1] === order;

                    if (isLastInGroup) {
                        const summary = newSummary.find(s => s.name === order.name && (s as any).color === order.color);
                        return { ...order, sum: summary?.sum || 0 };
                    }
                    return order.sum === 0 ? order : { ...order, sum: 0 };
                });

                return {
                    orders: finalOrders,
                    summaryOrders: newSummary,
                    total,
                    currentAmount
                };
}
