import { describe, expect, it } from "vitest";
import { fitAmount } from "./fitAmount";

describe("fitAmount", () => {
  it("keeps short amounts at the largest size", () => {
    expect(fitAmount("6,000", 440, 88)).toBe(88);
    expect(fitAmount("31,800", 440, 88)).toBe(88);
  });

  it("shrinks long amounts so they still fit the width", () => {
    for (const text of ["125,000", "1,250,000", "12,500,000"]) {
      const size = fitAmount(text, 440, 88);
      const em = [...text].reduce((s, ch) => s + (ch === "," ? 0.3 : 0.62), 0);
      expect(size * em).toBeLessThanOrEqual(440);
    }
    expect(fitAmount("12,500,000", 440, 88)).toBeLessThan(88);
  });

  it("handles an empty amount", () => {
    expect(fitAmount("", 440, 88)).toBe(88);
  });
});
