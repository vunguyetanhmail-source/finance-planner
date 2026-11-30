import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findFirst: vi.fn(), findMany: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("./prisma", () => ({ prisma: { transaction: { findFirst: mocks.findFirst, findMany: mocks.findMany } } }));

import { getTransaction, getTransactions } from "./transactions";

beforeEach(() => vi.resetAllMocks());

describe("getTransactions filters and ownership", () => {
  it("uses only the server-selected user when no filter is selected", async () => {
    mocks.findMany.mockResolvedValue([]);
    expect(await getTransactions("demo-user-id")).toEqual([]);
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: "demo-user-id" }, orderBy: [{ date: "desc" }, { id: "desc" }],
    }));
  });

  it("combines owner, type, category and dates inside the database query", async () => {
    await getTransactions("demo-user-id", {
      type: "EXPENSE", category: "FOOD", from: "2026-11-01", to: "2026-11-30",
    });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        userId: "demo-user-id", type: "EXPENSE", category: "FOOD",
        date: { gte: new Date("2026-11-01T00:00:00+07:00"), lt: new Date("2026-12-01T00:00:00+07:00") },
      },
    }));
  });

  it("strips a forged userId from the filter object", async () => {
    const input = { type: "EXPENSE" as const, userId: "another-user" };
    await getTransactions("demo-user-id", input);
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: "demo-user-id", type: "EXPENSE" },
    }));
  });

  it("refuses an invalid range before querying the database", async () => {
    await expect(getTransactions("demo-user-id", { from: "2026-12-01", to: "2026-11-30" })).rejects.toThrow();
    expect(mocks.findMany).not.toHaveBeenCalled();
  });
});

describe("getTransaction ownership", () => {
  it("scopes the edit lookup to both the record id and server-selected user", async () => {
    const row = { id: "owned-id", amount: 50_000 };
    mocks.findFirst.mockResolvedValue(row);
    expect(await getTransaction("demo-user-id", "owned-id")).toBe(row);
    expect(mocks.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "owned-id", userId: "demo-user-id" },
    }));
  });

  it("does not expose another user's record", async () => {
    const otherUserRecord = { id: "private-id", userId: "other-user" };
    mocks.findFirst.mockImplementation(async ({ where }) => (
      where.id === otherUserRecord.id && where.userId === otherUserRecord.userId
        ? otherUserRecord : null
    ));
    expect(await getTransaction("demo-user-id", "private-id")).toBeNull();
    expect(mocks.findFirst).toHaveBeenCalledTimes(1);
  });
});
