import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { TransactionFormState } from "../../lib/transaction-validation";

const mocks = vi.hoisted(() => ({
  findUser: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("../../lib/prisma", () => ({
  prisma: {
    user: { findUnique: mocks.findUser },
    transaction: { create: mocks.create, updateMany: mocks.updateMany },
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));

import { createTransaction, updateTransaction } from "./actions";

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
  mocks.findUser.mockResolvedValue({ id: "demo-user-id" });
  mocks.create.mockResolvedValue({ id: "created-id" });
  mocks.updateMany.mockResolvedValue({ count: 1 });
});

describe("updateTransaction", () => {
  it("updates only the server-selected owner's record and refreshes all affected pages", async () => {
    const form = makeFormData();
    form.set("amount", "70000");
    form.set("description", "  Ăn sáng đã sửa  ");
    form.set("userId", "someone-else");

    const state = await updateTransaction("owned-id", initialState, form);

    expect(mocks.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: "owned-id", userId: "demo-user-id" },
      data: {
        type: "EXPENSE", amount: 70_000, description: "Ăn sáng đã sửa",
        category: "FOOD", date: new Date("2026-11-29T00:00:00+07:00"),
      },
    });
    expect(mocks.create).not.toHaveBeenCalled();
    expect(state.status).toBe("success");
    expect(state.values.amount).toBe("70000");
    expect(mocks.revalidatePath.mock.calls).toEqual([
      ["/transactions"], ["/dashboard"], ["/transactions/owned-id/edit"],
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

  it("does not update when the demo user is missing", async () => {
    mocks.findUser.mockResolvedValue(null);
    const state = await updateTransaction("owned-id", initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });

  it("reports an unavailable record when no owned record matches, without revalidating", async () => {
    mocks.updateMany.mockResolvedValue({ count: 0 });
    const state = await updateTransaction("unavailable-id", initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(state.message).toBe("Không tìm thấy giao dịch để cập nhật.");
    expect(mocks.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "unavailable-id", userId: "demo-user-id" },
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

  it.each(["production", "test"])("blocks demo updates in %s before database access", async (mode) => {
    vi.stubEnv("NODE_ENV", mode);
    const state = await updateTransaction("owned-id", initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
});

afterEach(() => vi.unstubAllEnvs());

describe("createTransaction", () => {
  it("writes validated data for the server-selected demo user and refreshes both pages", async () => {
    const form = makeFormData();
    form.set("userId", "someone-else");
    const state = await createTransaction(initialState, form);
    expect(mocks.findUser).toHaveBeenCalledWith({
      where: { email: "demo@finance-planner.example" }, select: { id: true },
    });
    expect(mocks.create).toHaveBeenCalledExactlyOnceWith({ data: {
      userId: "demo-user-id", type: "EXPENSE", amount: 50_000, description: "Ăn trưa",
      category: "FOOD", date: new Date("2026-11-29T00:00:00+07:00"),
    } });
    expect(state.status).toBe("success");
    expect(state.values.amount).toBe("");
    expect(state.values.description).toBe("");
    expect(mocks.revalidatePath.mock.calls).toEqual([["/transactions"], ["/dashboard"]]);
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

  it("does not write if the demo user has not been seeded", async () => {
    mocks.findUser.mockResolvedValue(null);
    const state = await createTransaction(initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it.each(["production", "test"])("blocks demo writes in %s before database access", async (mode) => {
    vi.stubEnv("NODE_ENV", mode);
    const state = await createTransaction(initialState, makeFormData());
    expect(state.status).toBe("error");
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.create).not.toHaveBeenCalled();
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
