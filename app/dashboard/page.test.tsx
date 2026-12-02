import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), getSummary: vi.fn(), getMonthly: vi.fn(), getHistory: vi.fn() }));
vi.mock("../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("../../lib/dashboard", () => ({ getDashboardSummary: mocks.getSummary }));
vi.mock("../../lib/monthly-expense-data", () => ({ getMonthlyExpenses: mocks.getMonthly }));
vi.mock("./monthly-expenses", () => ({ default: () => null }));
vi.mock("../../lib/expense-history-data", () => ({ getExpenseHistory: mocks.getHistory }));
vi.mock("./expense-history", () => ({ default: () => null }));
vi.mock("../auth/user-menu", () => ({ default: () => null }));
vi.mock("next/server", () => ({ connection: vi.fn() }));

import DashboardPage from "./page";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "account-b", name: "B" });
  mocks.getMonthly.mockResolvedValue({ label: "Tháng 12/2026", total: 0, rows: [] });
  mocks.getHistory.mockResolvedValue({ total: 0, rows: [] });
  mocks.getSummary.mockResolvedValue({ income: 0, expense: 0, balance: 0, transactionCount: 0 });
});

describe("dashboard session access", () => {
  it("gets the summary for the session user", async () => {
    await DashboardPage();
    expect(mocks.getSummary).toHaveBeenCalledExactlyOnceWith("account-b");
    expect(mocks.getMonthly).toHaveBeenCalledExactlyOnceWith("account-b", expect.any(Date));
    expect(mocks.getHistory).toHaveBeenCalledExactlyOnceWith("account-b", expect.any(Date));
    expect(mocks.getHistory.mock.calls[0][1]).toBe(mocks.getMonthly.mock.calls[0][1]);
  });

  it("does not read a summary without authentication", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(DashboardPage()).rejects.toThrow("REDIRECT:/login");
    expect(mocks.getSummary).not.toHaveBeenCalled();
    expect(mocks.getMonthly).not.toHaveBeenCalled();
    expect(mocks.getHistory).not.toHaveBeenCalled();
  });
});
