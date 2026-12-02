import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ user: vi.fn(), transaction: vi.fn(), groups: vi.fn(), items: vi.fn(), update: vi.fn() }));
vi.mock("../../lib/dal", () => ({ requireUser: mocks.user }));
vi.mock("../../lib/prisma", () => ({ prisma: { $transaction: mocks.transaction } }));
import { claimWishlistMilestones } from "./milestone-actions";

const tx = { transaction: { groupBy: mocks.groups }, wishlistItem: { findMany: mocks.items, updateMany: mocks.update } };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({ id: "user-a" });
  mocks.transaction.mockImplementation(async callback => callback(tx));
  mocks.groups.mockResolvedValue([{ type: "INCOME", _sum: { amount: 9000 } }, { type: "EXPENSE", _sum: { amount: 1000 } }]);
  mocks.items.mockResolvedValue([{ id: "goal-a", name: "Laptop", cost: 10000, lastNotifiedMilestone: 0 }]);
  mocks.update.mockResolvedValue({ count: 1 });
});

describe("claim milestone notifications", () => {
  it("computes balance on the server and atomically claims every newly reached milestone", async () => {
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [
      { id: "goal-a:50", name: "Laptop", milestone: 50 }, { id: "goal-a:75", name: "Laptop", milestone: 75 },
    ] });
    expect(mocks.groups).toHaveBeenCalledWith({ by: ["type"], where: { userId: "user-a" }, _sum: { amount: true } });
    expect(mocks.items).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-a" } }));
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
      where: { id: "goal-a", userId: "user-a", cost: 10000, lastNotifiedMilestone: 0 },
      data: { lastNotifiedMilestone: 75 },
    });
  });
  it("returns nothing on reload and after balance falls and rises again", async () => {
    mocks.items.mockResolvedValue([{ id: "goal-a", name: "Laptop", cost: 10000, lastNotifiedMilestone: 75 }]);
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [] });
    mocks.groups.mockResolvedValue([]);
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [] });
    mocks.groups.mockResolvedValue([{ type: "INCOME", _sum: { amount: 8000 } }]);
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [] });
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("only returns the final unreported milestone after prior ones were claimed", async () => {
    mocks.items.mockResolvedValue([{ id: "goal-a", name: "Laptop", cost: 8000, lastNotifiedMilestone: 75 }]);
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [{ id: "goal-a:100", name: "Laptop", milestone: 100 }] });
  });
  it("does not return a toast when another tab wins or a target changes before the update", async () => {
    mocks.update.mockResolvedValue({ count: 0 });
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [] });
  });
  it("models two concurrent requests: only the compare-and-set winner receives notifications", async () => {
    let saved = 0;
    mocks.items.mockImplementation(async () => [{ id: "goal-a", name: "Laptop", cost: 10000, lastNotifiedMilestone: saved }]);
    mocks.update.mockImplementation(async ({ where, data }) => {
      if (saved !== where.lastNotifiedMilestone) return { count: 0 };
      saved = data.lastNotifiedMilestone;
      return { count: 1 };
    });
    const results = await Promise.all([claimWishlistMilestones(), claimWishlistMilestones()]);
    const notifications = results.flatMap(result => result.status === "success" ? result.notifications : []);
    expect(notifications.map(n => n.id)).toEqual(["goal-a:50", "goal-a:75"]);
    expect(saved).toBe(75);
  });
  it("does not advance any target for a zero or negative balance", async () => {
    mocks.groups.mockResolvedValue([{ type: "EXPENSE", _sum: { amount: 4000 } }]);
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [] });
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("handles empty wishlists and nullable sums", async () => {
    mocks.items.mockResolvedValue([]);
    mocks.groups.mockResolvedValue([{ type: "INCOME", _sum: { amount: null } }]);
    expect(await claimWishlistMilestones()).toEqual({ status: "success", notifications: [] });
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("scopes all reads and writes to the current session account", async () => {
    mocks.user.mockResolvedValue({ id: "user-b" });
    mocks.items.mockResolvedValue([{ id: "goal-b", name: "Book", cost: 10000, lastNotifiedMilestone: 0 }]);
    await claimWishlistMilestones();
    expect(mocks.groups).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-b" } }));
    expect(mocks.items).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "user-b" } }));
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ userId: "user-b", id: "goal-b" }) }));
  });
  it("rejects unauthenticated direct calls before touching the database", async () => {
    mocks.user.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(claimWishlistMilestones()).rejects.toThrow("REDIRECT:/login");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });
  it("does not expose database details when the transaction fails", async () => {
    mocks.transaction.mockRejectedValue(new Error("PRIVATE_DATABASE_URL"));
    const result = await claimWishlistMilestones();
    expect(result.status).toBe("error");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_DATABASE_URL");
  });
});
