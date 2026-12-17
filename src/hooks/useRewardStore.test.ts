import { beforeEach, describe, expect, it } from "vitest";
import { useRewardnHPStore } from "./useRewardStore";
import { findWinningOrders } from "@/domain/prize";
import { PAYOUT_RATES } from "@/domain/rates";
import type { Order } from "@/types/order";

const store = () => useRewardnHPStore.getState();

beforeEach(() => {
  useRewardnHPStore.setState(useRewardnHPStore.getInitialState(), true);
});

describe("รางวัลที่ 1 (Milestone 6)", () => {
  it("fills 3 ตัวบน and 2 ตัวบน from its last digits (owner's example 000101)", () => {
    store().setFirstPrize("000101");
    expect(store()).toMatchObject({ firstPrize: "000101", topThreeDigit: "101", topTwoDigit: "01" });
  });

  it("clears 3 ตัวบน and 2 ตัวบน while it is incomplete, and keeps digits only", () => {
    store().setFirstPrize("000101");
    store().setFirstPrize("00010");
    expect(store()).toMatchObject({ firstPrize: "00010", topThreeDigit: "", topTwoDigit: "" });
    store().setFirstPrize("27a2375x9");
    expect(store()).toMatchObject({ firstPrize: "272375", topThreeDigit: "375", topTwoDigit: "75" });
  });

  it("leaves the lower results alone", () => {
    store().setRewardDigit("417", "bot3digit1");
    store().setRewardDigit("83", "bot2digit");
    store().setFirstPrize("272375");
    expect(store()).toMatchObject({ botThreeDigit1: "417", botTwoDigit: "83" });
  });

  it("the prize rules pay on the numbers taken from it", () => {
    store().setFirstPrize("000101");
    const order = (o: Partial<Order>): Order => ({ id: "x", tm: 1, name: "A", number: "101", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o });
    const s = store();
    const results = { top3digit: s.topThreeDigit, top2digit: s.topTwoDigit, bot2digit: s.botTwoDigit, bot3digit1: s.botThreeDigit1, bot3digit2: s.botThreeDigit2 };
    const winners = findWinningOrders(
      [order({ id: "3", number: "101", top: 10 }), order({ id: "2", number: "01", top: 10 }), order({ id: "n", number: "000", top: 10 })],
      results, PAYOUT_RATES, s.HPNumbers,
    );
    expect(winners.map((w) => [w.number, w.rewardPrice])).toEqual([["101", 5500], ["01", 700]]);
  });
});
