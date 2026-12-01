import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ findMany: vi.fn(), findFirst: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./prisma", () => ({ prisma: { wishlistItem: mocks } }));
import { getWishlistItem, getWishlistItems } from "./wishlist";
beforeEach(() => vi.resetAllMocks());

describe("wishlist queries", () => {
  it("lists only the session-selected owner and orders by priority", async () => {
    mocks.findMany.mockResolvedValue([]);
    expect(await getWishlistItems("account-a")).toEqual([]);
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: "account-a" }, orderBy: [{ priority: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    }));
  });
  it("checks both owner and ID for the edit lookup", async () => {
    await getWishlistItem("account-a", "target-a");
    expect(mocks.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "account-a", id: "target-a" } }));
  });
  it("does not return another owner's target", async () => {
    mocks.findFirst.mockImplementation(async ({ where }) => where.userId === "account-b" ? { id: "target-b" } : null);
    expect(await getWishlistItem("account-a", "target-b")).toBeNull();
  });
});
