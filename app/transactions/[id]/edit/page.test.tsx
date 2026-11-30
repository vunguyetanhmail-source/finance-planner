import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), getTransaction: vi.fn(), notFound: vi.fn() }));
vi.mock("../../../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("../../../../lib/transactions", () => ({ getTransaction: mocks.getTransaction }));
vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("../../transaction-form", () => ({ default: () => null }));

import EditTransactionPage from "./page";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "account-a" });
  mocks.notFound.mockImplementation(() => { throw new Error("NOT_FOUND"); });
});

describe("edit page session ownership", () => {
  it("blocks a direct unauthenticated visit", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(EditTransactionPage({ params: Promise.resolve({ id: "record-b" }) })).rejects.toThrow("REDIRECT:/login");
    expect(mocks.getTransaction).not.toHaveBeenCalled();
  });

  it.each([null, undefined])("returns the same 404 for another user's or missing record", async record => {
    mocks.getTransaction.mockResolvedValue(record);
    await expect(EditTransactionPage({ params: Promise.resolve({ id: "record-b" }) })).rejects.toThrow("NOT_FOUND");
    expect(mocks.getTransaction).toHaveBeenCalledWith("account-a", "record-b");
  });
});
