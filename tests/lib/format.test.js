import { describe, expect, it } from "vitest";
import { formatShortDate, formatTaka } from "@/lib/format";

// FE-7.2 (plan §3.7): produce card formatting helpers.
describe("FE-7.2 formatTaka", () => {
  it("drops trailing zeros: 100.00 -> 100, 12.50 -> 12.5, 12500 -> 12,500", () => {
    expect(formatTaka("100.00")).toBe("100");
    expect(formatTaka("12.50")).toBe("12.5");
    expect(formatTaka("12500")).toBe("12,500");
  });

  it("formats finite numbers with thousands separators and at most two decimals", () => {
    expect(formatTaka(12500)).toBe("12,500");
    expect(formatTaka(12500.5)).toBe("12,500.5");
    expect(formatTaka("12500.75")).toBe("12,500.75");
    expect(formatTaka("12500.756")).toBe("12,500.76");
    expect(formatTaka(0)).toBe("0");
    expect(formatTaka("0.00")).toBe("0");
    expect(formatTaka(" 12.50 ")).toBe("12.5");
  });

  it("passes non-numeric values through as strings", () => {
    expect(formatTaka("abc")).toBe("abc");
    expect(formatTaka("N/A")).toBe("N/A");
    expect(formatTaka("")).toBe("");
    expect(formatTaka(null)).toBe("");
    expect(formatTaka(undefined)).toBe("");
    expect(formatTaka(NaN)).toBe("NaN");
    expect(formatTaka(Infinity)).toBe("Infinity");
  });
});

describe("FE-7.2 formatShortDate", () => {
  it("formats as '3 Nov 2026' (en-GB, numeric day, short month, year)", () => {
    // Local noon keeps the calendar day the same in every timezone.
    expect(formatShortDate(new Date(2026, 10, 3, 12))).toBe("3 Nov 2026");
    expect(formatShortDate("2026-11-03T12:00:00")).toBe("3 Nov 2026");
    expect(formatShortDate(new Date(2026, 0, 9, 12))).toBe("9 Jan 2026");
  });

  it("returns null for missing or invalid dates", () => {
    expect(formatShortDate(null)).toBeNull();
    expect(formatShortDate(undefined)).toBeNull();
    expect(formatShortDate("")).toBeNull();
    expect(formatShortDate("not-a-date")).toBeNull();
    expect(formatShortDate(new Date("invalid"))).toBeNull();
  });
});
