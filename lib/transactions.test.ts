import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("./prisma", () => ({ prisma: { transaction: { findFirst: mocks.findFirst } } }));

import { getTransaction } from "./transactions";

beforeEach(() => vi.resetAllMocks());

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
