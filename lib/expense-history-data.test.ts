import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ groupBy: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./prisma", () => ({ prisma: { transaction: { groupBy: mocks.groupBy } } }));
import { getExpenseHistory } from "./expense-history-data";

const now = new Date("2026-12-02T12:00:00Z");
beforeEach(() => vi.resetAllMocks());

describe("private expense history query", () => {
  it("scopes one aggregate query by owner, expense type and the six-month bounds", async () => {
    mocks.groupBy.mockResolvedValue([
      { date: new Date("2026-11-30T00:00:00Z"), _sum: { amount: 4000 } },
      { date: new Date("2026-12-01T00:00:00Z"), _sum: { amount: 135000 } },
    ]);
    const result = await getExpenseHistory("session-owner", now);
    expect(mocks.groupBy).toHaveBeenCalledExactlyOnceWith({
      by: ["date"], where: {
        userId: "session-owner", type: "EXPENSE",
        date: { gte: new Date("2026-06-30T17:00:00Z"), lt: new Date("2026-12-31T17:00:00Z") },
      }, _sum: { amount: true },
    });
    expect(result.rows.slice(-2).map(r => r.amount)).toEqual([4000, 135000]);
  });
  it("queries each account independently and fills null sums with zero", async () => {
    mocks.groupBy.mockResolvedValue([{ date: new Date("2026-12-02"), _sum: { amount: null } }]);
    await getExpenseHistory("account-a", now);
    const result = await getExpenseHistory("account-b", now);
    expect(mocks.groupBy.mock.calls.map(([args]) => args.where.userId)).toEqual(["account-a", "account-b"]);
    expect(result.total).toBe(0);
    expect(result.rows).toHaveLength(6);
  });
});
