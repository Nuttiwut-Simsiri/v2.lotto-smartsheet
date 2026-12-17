import { describe, expect, it } from "vitest";
import { congratsTier } from "./congratsTier";

describe("congratsTier", () => {
  it("picks the card by total prize: hundreds, thousands, tens of thousands, then 100,000 and up", () => {
    expect([0, 70, 350, 999].map((n) => congratsTier(n).level)).toEqual([1, 1, 1, 1]);
    expect([1_000, 1_750, 9_999].map((n) => congratsTier(n).level)).toEqual([2, 2, 2]);
    expect([10_000, 16_150, 99_999].map((n) => congratsTier(n).level)).toEqual([3, 3, 3]);
    expect([100_000, 550_000, 6_000_000].map((n) => congratsTier(n).level)).toEqual([4, 4, 4]);
  });
});
