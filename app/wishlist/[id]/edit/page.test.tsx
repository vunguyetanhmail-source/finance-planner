import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), item: vi.fn(), notFound: vi.fn() }));
vi.mock("../../../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("../../../../lib/wishlist", () => ({ getWishlistItem: mocks.item }));
vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("../../wishlist-form", () => ({ default: () => null }));
import EditWishlistPage from "./page";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "account-a" });
  mocks.notFound.mockImplementation(() => { throw new Error("NOT_FOUND"); });
});
describe("edit wishlist ownership", () => {
  it("queries with the session owner and returns 404 for missing or foreign targets", async () => {
    mocks.item.mockResolvedValue(null);
    await expect(EditWishlistPage({ params: Promise.resolve({ id: "target-b" }) })).rejects.toThrow("NOT_FOUND");
    expect(mocks.item).toHaveBeenCalledWith("account-a", "target-b");
  });
  it("blocks an unauthenticated direct URL", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(EditWishlistPage({ params: Promise.resolve({ id: "target-a" }) })).rejects.toThrow("REDIRECT:/login");
    expect(mocks.item).not.toHaveBeenCalled();
  });
});
