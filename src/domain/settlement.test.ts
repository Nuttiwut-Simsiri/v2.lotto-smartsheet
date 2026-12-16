import { describe, expect, it } from "vitest";
import { agentPaysDealer, COMMISSION_RATE, computeSettlement } from "./settlement";
import { legacySettlement } from "@/test/legacy/settlement.legacy";
import { createRandom } from "@/test/random";

describe("settlement", () => {
  it("commission is 20 % of total", () => {
    expect(COMMISSION_RATE).toBe(0.2);
    expect(computeSettlement(1000, 0, 0).commission).toBe(200);
  });

  it("worked example from the audit: total 1,000, prizes 300 → agent pays the dealer 500", () => {
    const s = computeSettlement(1000, 400, 300);
    expect(s).toEqual({ total: 1000, commission: 200, dealerBalance: -500, received: 400, outstanding: 600, prizes: 300 });
    expect(agentPaysDealer(s)).toBe(true);
  });

  it("prizes above 80 % of total → the dealer transfers the difference", () => {
    const s = computeSettlement(1000, 1000, 1300);
    expect(s.dealerBalance).toBe(500);
    expect(agentPaysDealer(s)).toBe(false);
  });

  it("exactly 80 % → balance 0, labelled as the dealer transferring", () => {
    const s = computeSettlement(1000, 0, 800);
    expect(s.dealerBalance).toBe(0);
    expect(agentPaysDealer(s)).toBe(false);
  });

  it("treats missing prizes as 0", () => {
    expect(computeSettlement(100, 0, undefined)).toMatchObject({ dealerBalance: -80, prizes: 0 });
  });

  it("yields NaN before the stores load (as the original did)", () => {
    const s = computeSettlement(undefined, undefined, undefined);
    expect(s.commission).toBeNaN();
    expect(s.outstanding).toBeNaN();
  });
});

describe("extracted settlement matches the original component code", () => {
  it("on 5,000 random inputs", () => {
    const r = createRandom(1216);
    const value = () =>
      r.pick([undefined, 0, NaN, r.int(0, 100_000), r.int(0, 1000) * 0.5, r.next() * 99_999]) as number | undefined;
    for (let i = 0; i < 5000; i++) {
      const total = value();
      const current = value();
      const prizes = value();
      const legacy = legacySettlement(prizes, total, current);
      const s = computeSettlement(total, current, prizes);

      expect(s.commission).toStrictEqual(legacy.nidProfit);
      expect(s.dealerBalance).toStrictEqual(legacy.paiProfit);
      expect(s.outstanding).toStrictEqual(legacy.remainAmount);
      expect(s.prizes).toStrictEqual(legacy.prizes);
      expect(agentPaysDealer(s) ? "จ่ายให้เจ้าเพิ่ม" : "เจ้าโอนให้เพิ่ม").toBe(legacy.label);
      expect(Math.abs(s.dealerBalance)).toStrictEqual(legacy.value);
    }
  });
});
