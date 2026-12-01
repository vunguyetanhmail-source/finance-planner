import { createElement, type AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), items: vi.fn(), summary: vi.fn() }));
vi.mock("../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("../../lib/wishlist", () => ({ getWishlistItems: mocks.items }));
vi.mock("../../lib/dashboard", () => ({ getDashboardSummary: mocks.summary }));
vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("next/link", () => ({ default: (props: AnchorHTMLAttributes<HTMLAnchorElement>) => createElement("a", props) }));
vi.mock("../auth/user-menu", () => ({ default: () => null }));
vi.mock("./wishlist-form", () => ({ default: () => null }));
vi.mock("./delete-wishlist-item", () => ({ default: () => null }));
import WishlistPage from "./page";
beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "account-a", name: "A" });
  mocks.items.mockResolvedValue([{ id: "target-a", name: "Laptop", cost: 10000, priority: "HIGH" }]);
  mocks.summary.mockResolvedValue({ balance: 5000 });
});
describe("wishlist page integration", () => {
  it("loads targets and total balance for the same session owner and shows accessible progress", async () => {
    const html = renderToStaticMarkup(await WishlistPage({ searchParams: Promise.resolve({}) }));
    expect(mocks.items).toHaveBeenCalledWith("account-a");
    expect(mocks.summary).toHaveBeenCalledWith("account-a");
    expect(html).toContain('value="50"'); expect(html).toContain('max="100"');
    expect(html).toContain('aria-label="Tiến độ mục tiêu Laptop"');
    expect(html).toContain('href="/wishlist/target-a/edit"');
  });
  it("shows zero progress for a negative balance", async () => {
    mocks.summary.mockResolvedValue({ balance: -4000 });
    const html = renderToStaticMarkup(await WishlistPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain('value="0"');
  });
  it("shows an empty state and deletion feedback", async () => {
    mocks.items.mockResolvedValue([]);
    const html = renderToStaticMarkup(await WishlistPage({ searchParams: Promise.resolve({ deleted: "1" }) }));
    expect(html).toContain("Chưa có mục tiêu nào"); expect(html).toContain("Đã xóa mục tiêu.");
  });
  it("blocks data access without a session", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(WishlistPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("REDIRECT:/login");
    expect(mocks.items).not.toHaveBeenCalled(); expect(mocks.summary).not.toHaveBeenCalled();
  });
});
