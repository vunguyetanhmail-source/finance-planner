import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), getSummary: vi.fn() }));
vi.mock("../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("../../lib/dashboard", () => ({ getDashboardSummary: mocks.getSummary }));
vi.mock("../auth/user-menu", () => ({ default: () => null }));
vi.mock("next/server", () => ({ connection: vi.fn() }));

import DashboardPage from "./page";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "account-b", name: "B" });
  mocks.getSummary.mockResolvedValue({ income: 0, expense: 0, balance: 0, transactionCount: 0 });
});

describe("dashboard session access", () => {
  it("gets the summary for the session user", async () => {
    await DashboardPage();
    expect(mocks.getSummary).toHaveBeenCalledExactlyOnceWith("account-b");
  });

  it("does not read a summary without authentication", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(DashboardPage()).rejects.toThrow("REDIRECT:/login");
    expect(mocks.getSummary).not.toHaveBeenCalled();
  });
});
