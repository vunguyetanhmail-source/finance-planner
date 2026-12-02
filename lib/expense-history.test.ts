import { describe, expect, it } from "vitest";
import { getExpenseHistoryPeriods, summarizeExpenseHistory } from "./expense-history";

const now = new Date("2026-12-02T12:00:00Z");
const group = (date: string, amount: number) => ({ date: new Date(date), amount });

describe("six Vietnam calendar months", () => {
  it("includes six chronological months and marks only the last as current", () => {
    const periods = getExpenseHistoryPeriods(now);
    expect(periods.map(p => p.key)).toEqual(["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
    expect(periods.map(p => p.isCurrent)).toEqual([false, false, false, false, false, true]);
    expect(periods[0].start.toISOString()).toBe("2026-06-30T17:00:00.000Z");
    expect(periods[5].end.toISOString()).toBe("2026-12-31T17:00:00.000Z");
    expect(periods[5].label).toBe("Tháng 12/2026");
  });
  it.each([
    ["2026-12-31T16:59:59.999Z", "2026-12", "2026-07"],
    ["2026-12-31T17:00:00.000Z", "2027-01", "2026-08"],
    ["2028-02-29T17:00:00.000Z", "2028-03", "2027-10"],
  ])("uses UTC+7 at boundary %s", (date, last, first) => {
    const periods = getExpenseHistoryPeriods(new Date(date));
    expect(periods[0].key).toBe(first);
    expect(periods[5].key).toBe(last);
    expect(periods.every((p, i) => i === 0 || +periods[i - 1].end === +p.start)).toBe(true);
  });
  it("rejects an invalid reference date", () => {
    expect(() => getExpenseHistoryPeriods(new Date(NaN))).toThrow(RangeError);
  });
});

describe("monthly sums and changes", () => {
  it("fills empty months with zero and leaves the first comparison unavailable", () => {
    const result = summarizeExpenseHistory([], now);
    expect(result.total).toBe(0);
    expect(result.rows).toHaveLength(6);
    expect(result.rows.every(r => r.amount === 0)).toBe(true);
    expect(result.rows[0].change).toBeNull();
    expect(result.rows[0].changeRate).toBeNull();
    expect(result.rows[1].change).toBe(0);
    expect(result.rows[1].changeRate).toBeNull();
  });
  it("sums multiple dates in the same Vietnam month and excludes both outside boundaries", () => {
    const result = summarizeExpenseHistory([
      group("2026-06-30T16:59:59.999Z", 900), group("2026-06-30T17:00:00Z", 10),
      group("2026-07-20T00:00:00Z", 20), group("2026-11-30T16:59:59.999Z", 4000),
      group("2026-11-30T17:00:00Z", 80000), group("2026-12-02T00:00:00Z", 55000),
      group("2026-12-31T17:00:00Z", 900),
    ], now);
    expect(result.rows.map(r => r.amount)).toEqual([30, 0, 0, 0, 4000, 135000]);
    expect(result.total).toBe(139030);
    expect(result.rows[5].change).toBe(131000);
    expect(result.rows[5].changeRate).toBe(32.75);
  });
  it("calculates decreases, increases and unchanged expenses without rounding money", () => {
    const result = summarizeExpenseHistory([
      group("2026-07-15", 100), group("2026-08-15", 50),
      group("2026-09-15", 75), group("2026-10-15", 75),
    ], now);
    expect(result.rows.slice(1, 4).map(r => [r.change, r.changeRate])).toEqual([[-50, -0.5], [25, 0.5], [0, 0]]);
  });
  it("does not divide by zero when spending begins after an empty month", () => {
    const row = summarizeExpenseHistory([group("2026-12-02", 1)], now).rows[5];
    expect(row.change).toBe(1);
    expect(row.changeRate).toBeNull();
  });
  it("reports a complete drop as minus 100 percent", () => {
    const row = summarizeExpenseHistory([group("2026-11-15", 100)], now).rows[5];
    expect(row.change).toBe(-100);
    expect(row.changeRate).toBe(-1);
  });
  it("handles leap-day spending at Vietnam midnight correctly", () => {
    const result = summarizeExpenseHistory([
      group("2028-02-29T16:59:59.999Z", 10), group("2028-02-29T17:00:00Z", 20),
    ], new Date("2028-03-02"));
    expect(result.rows.slice(-2).map(r => r.amount)).toEqual([10, 20]);
  });
});
