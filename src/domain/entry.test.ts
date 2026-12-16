import { describe, expect, it } from "vitest";
import {
  AMOUNTS_ERROR_TEXT, BASE_TYPES, ENTRY_ERROR_TEXT, QUICK_AMOUNTS, cleanNumberInput, cleanPriceInput,
  composeSetType, isValidNumber, pressNumberKey, pressPriceKey, splitSetType, validateAmounts, validateNewOrder,
} from "./entry";

const entry = (o: Partial<{ name: string; number: string; price: number; setType: string }>) => ({
  name: "A", number: "123", price: 10, setType: "บน", ...o,
});

describe("validateNewOrder", () => {
  it("accepts 2- and 3-digit numbers, including leading zeros", () => {
    for (const number of ["00", "05", "12", "000", "007", "999"]) {
      expect(validateNewOrder(entry({ number }))).toBeNull();
    }
  });

  it.each([[""], ["1"], ["1234"], ["1a"], ["12 "], ["-12"], ["1.5"]])("refuses number %j", (number) => {
    expect(validateNewOrder(entry({ number }))).toBe("number");
    expect(isValidNumber(number)).toBe(false);
  });

  it("requires a name", () => {
    expect(validateNewOrder(entry({ name: "" }))).toBe("name");
    expect(validateNewOrder(entry({ name: "  " }))).toBe("name");
  });

  it.each([[0], [-5], [NaN], [Infinity]])("refuses price %s", (price) => {
    expect(validateNewOrder(entry({ price }))).toBe("price");
  });

  it("refuses โต๊ด types for 2-digit numbers and allows them for 3 digits", () => {
    const todTypes = ["โต๊ด", "บน+โต๊ด", "บน+ล่าง+โต๊ด", "ชุด (โต๊ด)", "ชุด (บน+โต๊ด)", "ชุด (บน+ล่าง+โต๊ด)"];
    for (const setType of todTypes) {
      expect(validateNewOrder(entry({ number: "12", setType }))).toBe("tod2digit");
      expect(validateNewOrder(entry({ number: "123", setType }))).toBeNull();
    }
    for (const setType of ["บน", "ล่าง", "บน+ล่าง", "ชุด (บน)", "ชุด (ล่าง)", "ชุด (บน+ล่าง)", ""]) {
      expect(validateNewOrder(entry({ number: "12", setType }))).toBeNull();
    }
  });

  it("has a Thai message for every error", () => {
    for (const text of Object.values(ENTRY_ERROR_TEXT)) expect(text).toMatch(/[ก-๙]/);
  });
});

describe("type buttons and the ชุด switch", () => {
  const ALL_TYPES = [
    "บน", "โต๊ด", "ล่าง", "บน+ล่าง", "บน+โต๊ด", "บน+ล่าง+โต๊ด",
    "ชุด (บน)", "ชุด (ล่าง)", "ชุด (โต๊ด)", "ชุด (บน+ล่าง)", "ชุด (บน+โต๊ด)", "ชุด (บน+ล่าง+โต๊ด)",
  ];

  it("6 buttons × the switch give exactly the 12 types the app had", () => {
    const made = BASE_TYPES.flatMap((b) => [composeSetType(b, false), composeSetType(b, true)]);
    expect([...made].sort()).toEqual([...ALL_TYPES].sort());
  });

  it("every stored type maps back to its button and switch", () => {
    for (const t of ALL_TYPES) {
      const { base, permute } = splitSetType(t);
      expect(composeSetType(base, permute)).toBe(t);
    }
  });

  it("an empty or unknown type shows as บน, as the preview treats it", () => {
    expect(splitSetType("")).toEqual({ base: "บน", permute: false });
    expect(splitSetType(undefined)).toEqual({ base: "บน", permute: false });
    expect(splitSetType("xyz")).toEqual({ base: "บน", permute: false });
  });

  it("quick amounts are the owner's choice", () => {
    expect(QUICK_AMOUNTS).toEqual([5, 10, 20, 50, 100]);
  });
});

describe("number pad", () => {
  it("types up to 3 digits, keeps leading zeros, deletes and clears", () => {
    let v = "";
    for (const k of ["0", "5", "7", "9"] as const) v = pressNumberKey(v, k);
    expect(v).toBe("057");
    expect(pressNumberKey(v, "back")).toBe("05");
    expect(pressNumberKey(v, "clear")).toBe("");
    expect(pressNumberKey("", "back")).toBe("");
  });

  it("types a price of up to 6 digits; a leading 0 is dropped", () => {
    let p = 0;
    for (const k of ["0", "2", "5"] as const) p = pressPriceKey(p, k);
    expect(p).toBe(25);
    expect(pressPriceKey(p, "back")).toBe(2);
    expect(pressPriceKey(2, "back")).toBe(0);
    expect(pressPriceKey(999999, "1")).toBe(999999);
    expect(pressPriceKey(25, "clear")).toBe(0);
  });

  it("cleans typed or pasted text like the pad", () => {
    expect(cleanNumberInput("1a2-3 4")).toBe("123");
    expect(cleanNumberInput("05")).toBe("05");
    expect(cleanPriceInput("1,250")).toBe(1250);
    expect(cleanPriceInput("abc")).toBe(0);
    expect(cleanPriceInput("12345678")).toBe(123456);
  });
});

describe("validateAmounts (editing an order)", () => {
  const cur = { top: 20, tod: 0, bot: 0 };
  it("accepts whole non-negative amounts with at least one above 0", () => {
    expect(validateAmounts("123", { top: 0, tod: 10, bot: 5 }, cur)).toBeNull();
  });
  it("refuses negatives, fractions, NaN and all zero", () => {
    expect(validateAmounts("123", { top: -1, tod: 0, bot: 0 }, cur)).toBe("amount");
    expect(validateAmounts("123", { top: 1.5, tod: 0, bot: 0 }, cur)).toBe("amount");
    expect(validateAmounts("123", { top: NaN, tod: 0, bot: 0 }, cur)).toBe("amount");
    expect(validateAmounts("123", { top: 0, tod: 0, bot: 0 }, cur)).toBe("empty");
  });
  it("2-digit numbers get no new โต๊ด, but may keep or lower one they already had", () => {
    expect(validateAmounts("12", { top: 20, tod: 5, bot: 0 }, cur)).toBe("tod2digit");
    const old = { top: 0, tod: 30, bot: 0 };
    expect(validateAmounts("12", { top: 0, tod: 30, bot: 0 }, old)).toBeNull();
    expect(validateAmounts("12", { top: 0, tod: 10, bot: 0 }, old)).toBeNull();
    expect(validateAmounts("12", { top: 0, tod: 40, bot: 0 }, old)).toBe("tod2digit");
  });
  it("has a Thai message for every error", () => {
    for (const text of Object.values(AMOUNTS_ERROR_TEXT)) expect(text).toMatch(/[ก-๙]/);
  });
});
