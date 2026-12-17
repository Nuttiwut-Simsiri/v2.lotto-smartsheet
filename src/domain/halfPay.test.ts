import { describe, expect, it } from "vitest";
import { halfPayPreview } from "./halfPay";
import { expandHalfPayNumbers } from "./prize";

describe("halfPayPreview", () => {
  it("lists each number with its เลขกลับ, without repeats", () => {
    const p = halfPayPreview("123 112", "45");
    expect(p.listed).toEqual(["123", "112", "45"]);
    expect([...p.numbers].sort()).toEqual(["112", "121", "123", "132", "211", "213", "231", "312", "321", "45", "54"]);
    expect(p.invalid).toEqual([]);
  });

  it("accepts spaces and new lines between numbers, and flags entries that can never match", () => {
    const p = halfPayPreview("123\n 45  7 12a 1234", "");
    expect(p.listed).toEqual(["123", "45"]);
    expect(p.invalid).toEqual(["7", "12a", "1234"]);
  });

  it("covers exactly the valid numbers the prize rules treat as half-pay", () => {
    const three = "123 45 999", two = "67 07";
    const rules = new Set(expandHalfPayNumbers({ threeDigit: ["3 บน เต็ง โต๊ด", three, "/"], twoDigit: ["2 บน-ล่าง", two, "/"] }));
    expect(new Set(halfPayPreview(three, two).numbers)).toEqual(rules);
  });

  it("is empty for empty lists", () => {
    expect(halfPayPreview("", " ")).toEqual({ listed: [], numbers: [], invalid: [] });
  });
});
