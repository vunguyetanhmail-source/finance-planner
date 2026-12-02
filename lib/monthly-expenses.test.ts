import { describe, expect, it } from "vitest";
import { getVietnamMonth, summarizeMonthlyExpenses } from "./monthly-expenses";

describe("calendar month in Vietnam", () => {
  it.each([
    ["2026-11-30T16:59:59.999Z", "Tháng 11/2026", "2026-10-31T17:00:00.000Z", "2026-11-30T17:00:00.000Z"],
    ["2026-11-30T17:00:00.000Z", "Tháng 12/2026", "2026-11-30T17:00:00.000Z", "2026-12-31T17:00:00.000Z"],
    ["2026-12-15T05:00:00.000Z", "Tháng 12/2026", "2026-11-30T17:00:00.000Z", "2026-12-31T17:00:00.000Z"],
    ["2026-12-31T17:00:00.000Z", "Tháng 1/2027", "2026-12-31T17:00:00.000Z", "2027-01-31T17:00:00.000Z"],
    ["2028-02-29T10:00:00.000Z", "Tháng 2/2028", "2028-01-31T17:00:00.000Z", "2028-02-29T17:00:00.000Z"],
  ])("uses Vietnam boundaries for %s", (iso, label, start, end) => {
    const period = getVietnamMonth(new Date(iso));
    expect(period.label).toBe(label);
    expect(period.start.toISOString()).toBe(start);
    expect(period.end.toISOString()).toBe(end);
    expect(new Date(iso).getTime()).toBeGreaterThanOrEqual(period.start.getTime());
    expect(new Date(iso).getTime()).toBeLessThan(period.end.getTime());
  });
  it("rejects invalid dates", () => expect(() => getVietnamMonth(new Date(NaN))).toThrow(RangeError));
});

describe("monthly expense totals and shares", () => {
  it("calculates shares from the same total and sorts largest expenses first", () => {
    const result = summarizeMonthlyExpenses([{ category: "TRANSPORT", amount: 40000 }, { category: "FOOD", amount: 60000 }]);
    expect(result).toEqual({ total: 100000, rows: [
      { category: "FOOD", amount: 60000, share: 0.6 }, { category: "TRANSPORT", amount: 40000, share: 0.4 },
    ] });
  });
  it("handles an empty or zero-sum result without division by zero", () => {
    expect(summarizeMonthlyExpenses([])).toEqual({ total: 0, rows: [] });
    expect(summarizeMonthlyExpenses([{ category: "FOOD", amount: 0 }])).toEqual({ total: 0, rows: [] });
  });
  it("a single nonempty category represents 100 percent", () => {
    expect(summarizeMonthlyExpenses([{ category: "OTHER", amount: 12345 }]).rows[0].share).toBe(1);
  });
  it("uses a deterministic category order for equal amounts", () => {
    expect(summarizeMonthlyExpenses([{ category: "TRANSPORT", amount: 1 }, { category: "FOOD", amount: 1 }]).rows.map(row => row.category)).toEqual(["FOOD", "TRANSPORT"]);
  });
});
