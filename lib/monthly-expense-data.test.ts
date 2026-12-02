import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ groupBy: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./prisma", () => ({ prisma: { transaction: { groupBy: mocks.groupBy } } }));
import { getMonthlyExpenses } from "./monthly-expense-data";
const now = new Date("2026-12-02T12:00:00Z");
beforeEach(() => vi.resetAllMocks());

describe("private monthly expense query", () => {
  it("filters by owner, expense type and inclusive start/exclusive end before grouping", async () => {
    mocks.groupBy.mockResolvedValue([{ category: "FOOD", _sum: { amount: 80000 } }, { category: "TRANSPORT", _sum: { amount: 55000 } }]);
    const result = await getMonthlyExpenses("session-owner", now);
    expect(mocks.groupBy).toHaveBeenCalledExactlyOnceWith({
      by: ["category"], where: {
        userId: "session-owner", type: "EXPENSE",
        date: { gte: new Date("2026-11-30T17:00:00Z"), lt: new Date("2026-12-31T17:00:00Z") },
      }, _sum: { amount: true },
    });
    expect(result.label).toBe("Tháng 12/2026");
    expect(result.total).toBe(135000);
  });
  it("keeps account B scoped separately from account A", async () => {
    mocks.groupBy.mockResolvedValue([]);
    await getMonthlyExpenses("account-a", now);
    expect(await getMonthlyExpenses("account-b", now)).toEqual({ label: "Tháng 12/2026", total: 0, rows: [] });
    expect(mocks.groupBy.mock.calls.map(([args]) => args.where.userId)).toEqual(["account-a", "account-b"]);
  });
  it("handles nullable category totals without producing a pie slice", async () => {
    mocks.groupBy.mockResolvedValue([{ category: "FOOD", _sum: { amount: null } }]);
    expect(await getMonthlyExpenses("account-a", now)).toEqual({ label: "Tháng 12/2026", total: 0, rows: [] });
  });
});
