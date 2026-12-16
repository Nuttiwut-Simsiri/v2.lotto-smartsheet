import { describe, expect, it } from "vitest";
import { ENTRY_ERROR_TEXT, isValidNumber, validateNewOrder } from "./entry";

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
