import { describe, expect, it } from "vitest";
import { cleanResult, firstPrizePlaces, hasAnyResult, topResultsFrom } from "./results";

describe("topResultsFrom (owner's example: 000101 → 3 ตัวบน 101, 2 ตัวบน 01)", () => {
  it("takes 3 ตัวบน and 2 ตัวบน from the last digits of รางวัลที่ 1", () => {
    expect(topResultsFrom("000101")).toEqual({ top3digit: "101", top2digit: "01" });
    expect(topResultsFrom("272375")).toEqual({ top3digit: "375", top2digit: "75" });
  });

  it("gives nothing until all 6 digits are entered", () => {
    expect(topResultsFrom("")).toEqual({ top3digit: "", top2digit: "" });
    expect(topResultsFrom("27237")).toEqual({ top3digit: "", top2digit: "" });
  });

  it("ignores anything that is not a digit", () => {
    expect(topResultsFrom("27-23 75")).toEqual({ top3digit: "375", top2digit: "75" });
  });
});

describe("cleanResult", () => {
  it("keeps digits only, up to the field's length, leading zeros included", () => {
    expect(cleanResult("0a8", 3)).toBe("08");
    expect(cleanResult("1234", 3)).toBe("123");
    expect(cleanResult("05", 2)).toBe("05");
  });
});

describe("firstPrizePlaces", () => {
  it("shows all 6 digits when they agree with 3 ตัวบน and 2 ตัวบน", () => {
    expect(firstPrizePlaces({ firstPrize: "000101", top3digit: "101", top2digit: "01" })).toEqual(["0", "0", "0", "1", "0", "1"]);
  });

  it("shows only the last digits for a round saved without รางวัลที่ 1", () => {
    expect(firstPrizePlaces({ top3digit: "123", top2digit: "45" })).toEqual([null, null, null, "1", "2", "3"]);
    expect(firstPrizePlaces({ top3digit: "", top2digit: "45" })).toEqual([null, null, null, null, "4", "5"]);
    expect(firstPrizePlaces({})).toEqual([null, null, null, null, null, null]);
  });

  it("shows a number being typed from the left", () => {
    expect(firstPrizePlaces({ firstPrize: "272", top3digit: "", top2digit: "" })).toEqual(["2", "7", "2", null, null, null]);
  });

  it("trusts 3 ตัวบน when a stored รางวัลที่ 1 disagrees with it", () => {
    expect(firstPrizePlaces({ firstPrize: "000101", top3digit: "999", top2digit: "99" })).toEqual([null, null, null, "9", "9", "9"]);
  });
});

describe("hasAnyResult", () => {
  it("is false only when nothing has been entered", () => {
    expect(hasAnyResult({})).toBe(false);
    expect(hasAnyResult({ top2digit: "", bot2digit: "", top3digit: "", bot3digit1: "", bot3digit2: "" })).toBe(false);
    expect(hasAnyResult({ bot3digit2: "408" })).toBe(true);
  });
});
