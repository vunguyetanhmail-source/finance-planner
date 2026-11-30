import { createElement, type AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(), getTransactions: vi.fn(), connection: vi.fn(), notFound: vi.fn(),
}));

vi.mock("../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("../auth/user-menu", () => ({ default: () => null }));
vi.mock("../../lib/transactions", () => ({ getTransactions: mocks.getTransactions }));
vi.mock("next/server", () => ({ connection: mocks.connection }));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("next/link", () => ({
  default: (props: AnchorHTMLAttributes<HTMLAnchorElement>) => createElement("a", props),
}));
vi.mock("./transaction-form", () => ({ default: () => null }));
vi.mock("./delete-transaction", () => ({ default: () => null }));

import TransactionsPage from "./page";

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NODE_ENV", "development");
  mocks.requireUser.mockResolvedValue({ id: "server-user" });
  mocks.getTransactions.mockResolvedValue([]);
  mocks.notFound.mockImplementation(() => { throw new Error("NOT_FOUND"); });
});
afterEach(() => vi.unstubAllEnvs());

describe("transaction page server integration", () => {
  it("loads URL filters on the server and distinguishes an empty filtered result", async () => {
    const html = renderToStaticMarkup(await TransactionsPage({
      searchParams: Promise.resolve({ type: "EXPENSE", category: "FOOD", from: "2026-11-30", to: "2026-11-30", userId: "forged" }),
    }));
    expect(mocks.getTransactions).toHaveBeenCalledExactlyOnceWith("server-user", {
      type: "EXPENSE", category: "FOOD", from: "2026-11-30", to: "2026-11-30",
    });
    expect(html).toContain('method="get"');
    expect(html).toContain('value="2026-11-30"');
    expect(html).toContain("Không có giao dịch khớp bộ lọc.");
  });

  it("shows field errors and never queries transactions for a malformed URL", async () => {
    const html = renderToStaticMarkup(await TransactionsPage({
      searchParams: Promise.resolve({ from: "2026-02-30" }),
    }));
    expect(mocks.getTransactions).not.toHaveBeenCalled();
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('id="filter-from-error"');
    expect(html).toContain("Bộ lọc không hợp lệ.");
    expect(html).not.toContain("Chưa có giao dịch nào.");
  });

  it("shows unfiltered emptiness separately and lets users reset filters", async () => {
    const html = renderToStaticMarkup(await TransactionsPage({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Chưa có giao dịch nào.");
    expect(html).toContain('href="/transactions"');
    expect(html).not.toContain("Đang áp dụng bộ lọc");
  });

  it("shows deletion feedback even after the last matching transaction disappears", async () => {
    const html = renderToStaticMarkup(await TransactionsPage({
      searchParams: Promise.resolve({ deleted: "1", category: "FOOD" }),
    }));
    expect(html).toContain("Đã xóa giao dịch.");
    expect(html).toContain('role="status"');
    expect(html).toContain("Không có giao dịch khớp bộ lọc.");
    expect(html).toContain('value="FOOD" selected=""');
  });

  it("rejects unauthenticated page access before reading transactions", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(TransactionsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("REDIRECT:/login");
    expect(mocks.getTransactions).not.toHaveBeenCalled();
  });

  it("allows production access with a valid session", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await TransactionsPage({ searchParams: Promise.resolve({}) });
    expect(mocks.requireUser).toHaveBeenCalledOnce();
    expect(mocks.getTransactions).toHaveBeenCalledWith("server-user", { type: "", category: "", from: "", to: "" });
  });
});
