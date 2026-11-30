import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getUser: vi.fn(), getTransactions: vi.fn() }));
vi.mock("../../../lib/dal", () => ({ getUser: mocks.getUser }));
vi.mock("../../../lib/transactions", () => ({ getTransactions: mocks.getTransactions }));

import { GET } from "./route";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.getUser.mockResolvedValue({ id: "account-a" });
  mocks.getTransactions.mockResolvedValue([]);
});

describe("GET /api/transactions", () => {
  it("returns JSON 401 without querying private data when logged out", async () => {
    mocks.getUser.mockResolvedValue(null);
    const response = await GET(new Request("http://localhost/api/transactions"));
    expect(response.status).toBe(401);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(mocks.getTransactions).not.toHaveBeenCalled();
  });

  it.each(["account-a", "account-b"])("uses the current %s session and ignores a URL userId", async owner => {
    mocks.getUser.mockResolvedValue({ id: owner });
    mocks.getTransactions.mockResolvedValue([{ id: "owned-record" }]);
    const response = await GET(new Request("http://localhost/api/transactions?userId=forged&type=EXPENSE&category=FOOD"));
    expect(response.status).toBe(200);
    expect(mocks.getTransactions).toHaveBeenCalledWith(owner, { type: "EXPENSE", category: "FOOD", from: "", to: "" });
    expect(await response.json()).toEqual({ transactions: [{ id: "owned-record" }] });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it.each(["from=2026-02-30", "type=INCOME&type=EXPENSE", "category=INVALID"])("rejects malformed filters %s", async query => {
    const response = await GET(new Request(`http://localhost/api/transactions?${query}`));
    expect(response.status).toBe(400);
    expect(mocks.getTransactions).not.toHaveBeenCalled();
  });

  it("does not return raw database details", async () => {
    mocks.getTransactions.mockRejectedValue(new Error("PRIVATE_DATABASE_DETAILS"));
    const response = await GET(new Request("http://localhost/api/transactions"));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("PRIVATE_DATABASE_DETAILS");
  });

  it("fails closed if checking the session fails", async () => {
    mocks.getUser.mockRejectedValue(new Error("PRIVATE_AUTH_FAILURE"));
    const response = await GET(new Request("http://localhost/api/transactions"));
    expect(response.status).toBe(500);
    expect(mocks.getTransactions).not.toHaveBeenCalled();
  });
});
