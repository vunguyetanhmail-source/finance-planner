import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { DeleteTransactionState, TransactionFormState } from "../../lib/transaction-validation";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
  redirect: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("../../lib/prisma", () => ({
  prisma: {
    transaction: { create: mocks.create, updateMany: mocks.updateMany, deleteMany: mocks.deleteMany },
  },
}));
vi.mock("../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { createTransaction, deleteTransaction, updateTransaction } from "./actions";

const initialState: TransactionFormState = {
  status: "idle", message: "", fieldErrors: {}, revision: "initial",
  values: { type: "EXPENSE", amount: "", description: "", category: "FOOD", date: "2026-11-29" },
};

function makeFormData() {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    type: "EXPENSE", amount: "50000", description: "Ăn trưa", category: "FOOD", date: "2026-11-29",
  })) form.set(key, value);
  return form;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NODE_ENV", "development");
  mocks.requireUser.mockResolvedValue({ id: "session-user-a" });
  mocks.create.mockResolvedValue({ id: "created-id" });
  mocks.updateMany.mockResolvedValue({ count: 1 });
  mocks.deleteMany.mockResolvedValue({ count: 1 });
  mocks.redirect.mockImplementation((url: string) => { throw new Error(`REDIRECT:${url}`); });
});

describe("deleteTransaction", () => {
  const state: DeleteTransactionState = { status: "idle", message: "" };

  it("deletes only the server-selected owner's record, invalidates affected pages and redirects", async () => {
    const form = new FormData();
    form.set("userId", "another-user");
    await expect(deleteTransaction("owned-id", state, form)).rejects.toThrow("REDIRECT:/transactions?deleted=1");
    expect(mocks.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: "owned-id", userId: "session-user-a" },
    });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.revalidatePath.mock.calls).toEqual([
      ["/transactions"], ["/dashboard"], ["/wishlist"], ["/transactions/owned-id/edit"],
    ]);
  });

  it("preserves validated filters in the local redirect and ignores a client returnTo", async () => {
    const form = new FormData();
    for (const [name, value] of Object.entries({
      type: "EXPENSE", category: "FOOD", from: "2026-11-01", to: "2026-11-30",
      returnTo: "https://untrusted.example/", userId: "another-user",
    })) form.set(name, value);
    await expect(deleteTransaction("owned-id", state, form)).rejects.toThrow(
      "REDIRECT:/transactions?type=EXPENSE&category=FOOD&from=2026-11-01&to=2026-11-30&deleted=1",
    );
  });

  it.each(["", "x".repeat(192)])("rejects invalid id %j before database access", async (id) => {
    expect((await deleteTransaction(id, state, new FormData())).status).toBe("error");
    expect(mocks.requireUser).toHaveBeenCalledOnce();
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });

  it("rejects invalid return filters before deleting", async () => {
    const form = new FormData();
    form.set("category", "NOT_A_CATEGORY");
    expect((await deleteTransaction("owned-id", state, form)).status).toBe("error");
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });

  it("rejects a direct unauthenticated delete before writing", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(deleteTransaction("owned-id", state, new FormData())).rejects.toThrow("REDIRECT:/login");
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });

  it("reports an unavailable record without revealing ownership or refreshing pages", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 0 });
    const result = await deleteTransaction("foreign-or-missing-id", state, new FormData());
    expect(result).toEqual({ status: "error", message: "Không tìm thấy giao dịch để xóa." });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("hides database errors without redirecting or refreshing", async () => {
    mocks.deleteMany.mockRejectedValue(new Error("PRIVATE_DATABASE_DETAILS"));
    const result = await deleteTransaction("owned-id", state, new FormData());
    expect(result.status).toBe("error");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_DATABASE_DETAILS");
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it.each(["production", "test"])("allows authenticated deletes in %s", async mode => {
    vi.stubEnv("NODE_ENV", mode);
    await expect(deleteTransaction("owned-id", state, new FormData())).rejects.toThrow("REDIRECT:/transactions?deleted=1");
    expect(mocks.deleteMany).toHaveBeenCalledOnce();
  });
});

describe("updateTransaction", () => {
  it("updates only the server-selected owner's record and refreshes all affected pages", async () => {
    const form = makeFormData();
    form.set("amount", "70000");
    form.set("description", "  Ăn sáng đã sửa  ");
    form.set("userId", "someone-else");

    const state = await updateTransaction("owned-id", initialState, form);

    expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: "owned-id", userId: "session-user-a" },
      data: {
        type: "EXPENSE", amount: 70_000, description: "Ăn sáng đã sửa",
        category: "FOOD", date: new Date("2026-11-29T00:00:00+07:00"),
      },
    });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(state.status).toBe("success");
    expect(state.values.amount).toBe("70000");
    expect(mocks.revalidatePath.mock.calls).toEqual([
      ["/transactions"], ["/dashboard"], ["/wishlist"], ["/transactions/owned-id/edit"],
    ]);
  });

  it("allows changing the transaction type and category", async () => {
    const form = makeFormData();
    form.set("type", "INCOME");
    form.set("category", "SALARY");

    const state = await updateTransaction("owned-id", initialState, form);

    expect(state.status).toBe("success");
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ type: "INCOME", category: "SALARY" }),
    }));
  });

  it.each([
    ["amount", "-1"],
    ["date", "2026-02-30"],
    ["description", ""],
  ])("rejects invalid %s without updating", async (field, value) => {
    const form = makeFormData();
    form.set(field, value);
    const state = await updateTransaction("owned-id", initialState, form);

    expect(state.status).toBe("error");
    expect(state.fieldErrors[field as keyof typeof state.fieldErrors]?.length).toBeGreaterThan(0);
    expect(state.values[field as keyof typeof state.values]).toBe(value);
    expect(mocks.updateMany).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it.each(["", "x".repeat(192)])("rejects invalid record id %j", async (id) => {
    const state = await updateTransaction(id, initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("rejects a direct unauthenticated update before writing", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(updateTransaction("owned-id", initialState, makeFormData())).rejects.toThrow("REDIRECT:/login");
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("reports an unavailable record when no owned record matches, without revalidating", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    const state = await updateTransaction("unavailable-id", initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(state.message).toBe("Không tìm thấy giao dịch để cập nhật.");
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "unavailable-id", userId: "session-user-a" },
    }));
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("hides database error details and retains the edited values", async () => {
    mocks.updateMany.mockRejectedValue(new Error("PRIVATE_DATABASE_DETAILS"));
    const state = await updateTransaction("owned-id", initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(JSON.stringify(state)).not.toContain("PRIVATE_DATABASE_DETAILS");
    expect(state.values.amount).toBe("50000");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it.each(["production", "test"])("allows authenticated updates in %s", async mode => {
    vi.stubEnv("NODE_ENV", mode);
    expect((await updateTransaction("owned-id", initialState, makeFormData())).status).toBe("success");
    expect(mocks.updateMany).toHaveBeenCalledOnce();
  });
});

afterEach(() => vi.unstubAllEnvs());

describe("cross-account writes", () => {
  it("cannot update account B's record while signed in as A", async () => {
    mocks.updateMany.mockImplementation(async ({ where }) => ({ count: where.userId === "account-b" ? 1 : 0 }));
    expect((await updateTransaction("record-b", initialState, makeFormData())).status).toBe("error");
    mocks.requireUser.mockResolvedValue({ id: "account-b" });
    expect((await updateTransaction("record-b", initialState, makeFormData())).status).toBe("success");
    expect(mocks.updateMany.mock.calls.map(([arg]) => arg.where.userId)).toEqual(["session-user-a", "account-b"]);
  });

  it("cannot delete account B's record while signed in as A", async () => {
    mocks.deleteMany.mockImplementation(async ({ where }) => ({ count: where.userId === "account-b" ? 1 : 0 }));
    const state: DeleteTransactionState = { status: "idle", message: "" };
    expect((await deleteTransaction("record-b", state, new FormData())).status).toBe("error");
    mocks.requireUser.mockResolvedValue({ id: "account-b" });
    await expect(deleteTransaction("record-b", state, new FormData())).rejects.toThrow("REDIRECT:/transactions?deleted=1");
    expect(mocks.deleteMany.mock.calls.map(([arg]) => arg.where.userId)).toEqual(["session-user-a", "account-b"]);
  });
});

describe("createTransaction", () => {
  it("writes validated data for the authenticated session user and refreshes both pages", async () => {
    const form = makeFormData();
    form.set("userId", "someone-else");
    const state = await createTransaction(initialState, form);
    expect(mocks.requireUser).toHaveBeenCalledOnce();
    expect(mocks.create).toHaveBeenCalledExactlyOnceWith({ data: {
      userId: "session-user-a", type: "EXPENSE", amount: 50_000, description: "Ăn trưa",
      category: "FOOD", date: new Date("2026-11-29T00:00:00+07:00"),
    } });
    expect(state.status).toBe("success");
    expect(state.values.amount).toBe("");
    expect(state.values.description).toBe("");
    expect(mocks.revalidatePath.mock.calls).toEqual([["/transactions"], ["/dashboard"], ["/wishlist"]]);
  });

  it("returns field errors and preserves input without writing invalid data", async () => {
    const form = makeFormData();
    form.set("amount", "-50000");
    const state = await createTransaction(initialState, form);
    expect(state.status).toBe("error");
    expect(state.fieldErrors.amount?.length).toBeGreaterThan(0);
    expect(state.values.amount).toBe("-50000");
    expect(mocks.create).not.toHaveBeenCalled();
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects a missing form field", async () => {
    const form = makeFormData();
    form.delete("description");
    const state = await createTransaction(initialState, form);
    expect(state.fieldErrors.description?.length).toBeGreaterThan(0);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects a direct unauthenticated create before writing", async () => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    await expect(createTransaction(initialState, makeFormData())).rejects.toThrow("REDIRECT:/login");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it.each(["production", "test"])("allows authenticated writes in %s", async mode => {
    vi.stubEnv("NODE_ENV", mode);
    expect((await createTransaction(initialState, makeFormData())).status).toBe("success");
    expect(mocks.create).toHaveBeenCalledOnce();
  });

  it("keeps database error details out of the response", async () => {
    mocks.create.mockRejectedValue(new Error("PRIVATE_DATABASE_DETAILS"));
    const state = await createTransaction(initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(JSON.stringify(state)).not.toContain("PRIVATE_DATABASE_DETAILS");
    expect(state.values.description).toBe("Ăn trưa");
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
