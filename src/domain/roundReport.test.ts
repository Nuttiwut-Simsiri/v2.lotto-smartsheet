import { describe, expect, it } from "vitest";
import { roundReport } from "./roundReport";
import { newRound, type Round } from "./workspace";
import type { Order } from "@/types/order";

const order = (o: Partial<Order>): Order => ({
  id: "id", tm: 1, name: "A", number: "12", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
});

describe("roundReport", () => {
  it("gives the same totals, prizes and settlement the live screens show for that round", () => {
    const round: Round = {
      ...newRound("r", 1),
      closedAt: 2,
      orders: [
        order({ id: "1", name: "A", number: "45", top: 10 }),           // 2 ตัวบน wins 700
        order({ id: "2", tm: 2, name: "B", number: "123", top: 10, tod: 10 }), // 3 บน 5500 + โต๊ด 1000, half-pay
        order({ id: "3", tm: 3, name: "A", number: "99", bot: 20 }),
      ],
      paidCustomers: ["B"],
      results: { top2digit: "45", bot2digit: "67", top3digit: "123", bot3digit1: "", bot3digit2: "" },
      halfPay: { threeDigit: "321", twoDigit: "" },
    };
    const report = roundReport(round);

    expect(report.customers).toEqual([
      { name: "A", color: "c", numbers: "45 99", sum: 30, isPaid: false, prize: 700 },
      { name: "B", color: "c", numbers: "123", sum: 20, isPaid: true, prize: 3250 },
    ]);
    expect(report.winnerCount).toBe(2);
    expect(report.settlement).toEqual({
      total: 50, commission: 10, dealerBalance: 3950 - 40, received: 20, outstanding: 30, prizes: 3950,
    });
  });

  it("handles an empty round", () => {
    expect(roundReport(newRound("r", 1))).toMatchObject({ customers: [], winnerCount: 0, settlement: { total: 0, prizes: 0 } });
  });
});
