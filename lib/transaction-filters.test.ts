import { describe, expect, it } from "vitest";

import {
  parseTransactionFilters, transactionDateRange, transactionFilterSchema, transactionListUrl,
} from "./transaction-filters";

describe("transaction URL filters", () => {
  it("treats missing and blank parameters as no filter", () => {
    const expected = { type: "", category: "", from: "", to: "" } as const;
    expect(transactionFilterSchema.parse({})).toEqual(expected);
    expect(parseTransactionFilters(expected)).toMatchObject({ success: true, data: expected });
    expect(transactionListUrl(expected)).toBe("/transactions");
  });

  it("accepts combined filters and strips keys outside the allowlist", () => {
    const result = parseTransactionFilters({
      type: "INCOME", category: "SALARY", from: "2026-11-01", to: "2026-11-30",
      userId: "another-user", orderBy: "amount", deleted: "1",
    });
    expect(result.success).toBe(true);
    if (!result.success) throw new Error("Expected valid filters");
    expect(Object.keys(result.data)).toEqual(["type", "category", "from", "to"]);
    expect(transactionListUrl(result.data)).toBe("/transactions?type=INCOME&category=SALARY&from=2026-11-01&to=2026-11-30");
  });

  it.each([
    ["type", "INVALID"], ["category", "INVALID"],
    ["from", "2026-02-30"], ["to", "2026-11-31"],
    ["from", "30/11/2026"], ["to", "2026-11-30T12:00:00Z"],
  ])("rejects invalid %s=%s with a field error", (field, value) => {
    const result = parseTransactionFilters({ [field]: value });
    expect(result.success).toBe(false);
    expect(result.fieldErrors[field as keyof typeof result.fieldErrors]?.length).toBeGreaterThan(0);
  });

  it.each(["type", "category", "from", "to"])("rejects repeated %s parameters", (field) => {
    const result = parseTransactionFilters({ [field]: ["", ""] });
    expect(result.success).toBe(false);
    expect(result.fieldErrors[field as keyof typeof result.fieldErrors]?.length).toBeGreaterThan(0);
  });

  it("rejects a reversed range on the ending date field", () => {
    const result = parseTransactionFilters({ from: "2026-12-01", to: "2026-11-30" });
    expect(result.success).toBe(false);
    expect(result.fieldErrors.to).toContain("Đến ngày phải bằng hoặc sau Từ ngày.");
  });

  it("includes the whole selected day in Vietnam and excludes next midnight", () => {
    const range = transactionDateRange(transactionFilterSchema.parse({ from: "2026-11-30", to: "2026-11-30" }));
    expect(range).toEqual({
      gte: new Date("2026-11-29T17:00:00.000Z"),
      lt: new Date("2026-11-30T17:00:00.000Z"),
    });
    const start = range.gte!.getTime();
    const end = range.lt!.getTime();
    expect(new Date("2026-11-30T23:59:59.999+07:00").getTime()).toBeLessThan(end);
    expect(new Date("2026-12-01T00:00:00+07:00").getTime()).toBe(end);
    expect(end - start).toBe(86_400_000);
  });

  it("handles leap day and the year boundary", () => {
    expect(transactionDateRange(transactionFilterSchema.parse({ to: "2028-02-29" })).lt)
      .toEqual(new Date("2028-03-01T00:00:00+07:00"));
    expect(transactionDateRange(transactionFilterSchema.parse({ to: "2026-12-31" })).lt)
      .toEqual(new Date("2027-01-01T00:00:00+07:00"));
  });

  it("supports either endpoint without inventing the missing endpoint", () => {
    expect(transactionDateRange(transactionFilterSchema.parse({ from: "2026-11-01" })))
      .toEqual({ gte: new Date("2026-11-01T00:00:00+07:00") });
    expect(transactionDateRange(transactionFilterSchema.parse({ to: "2026-11-30" })))
      .toEqual({ lt: new Date("2026-12-01T00:00:00+07:00") });
    expect(transactionDateRange(transactionFilterSchema.parse({}))).toEqual({});
  });
});
