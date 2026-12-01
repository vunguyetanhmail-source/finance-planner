import { beforeEach, describe, expect, it, vi } from "vitest";
import type { WishlistFormState } from "../../lib/wishlist-validation";

const mocks = vi.hoisted(() => ({ requireUser: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn(), revalidate: vi.fn(), redirect: vi.fn() }));
vi.mock("../../lib/dal", () => ({ requireUser: mocks.requireUser }));
vi.mock("../../lib/prisma", () => ({ prisma: { wishlistItem: { create: mocks.create, updateMany: mocks.updateMany, deleteMany: mocks.deleteMany } } }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
import { createWishlistItem, deleteWishlistItem, updateWishlistItem } from "./actions";

const state: WishlistFormState = { status: "idle", message: "", fieldErrors: {}, values: { name: "", cost: "", priority: "MEDIUM" }, revision: "initial" };
const deleteState = { status: "idle" as const, message: "" };
function form() {
  const data = new FormData();
  for (const [key, value] of Object.entries({ name: " Laptop ", cost: "1000000", priority: "HIGH", userId: "forged", confirm: "yes" })) data.set(key, value);
  return data;
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.requireUser.mockResolvedValue({ id: "account-a" });
  mocks.updateMany.mockResolvedValue({ count: 1 });
  mocks.deleteMany.mockResolvedValue({ count: 1 });
  mocks.redirect.mockImplementation((url: string) => { throw new Error(`REDIRECT:${url}`); });
});

describe("wishlist mutations and session ownership", () => {
  it("creates a validated target for the session owner and clears the form", async () => {
    const result = await createWishlistItem(state, form());
    expect(mocks.create).toHaveBeenCalledExactlyOnceWith({ data: { name: "Laptop", cost: 1000000, priority: "HIGH", userId: "account-a" } });
    expect(result.status).toBe("success");
    expect(result.values).toEqual({ name: "", cost: "", priority: "MEDIUM" });
    expect(mocks.revalidate.mock.calls).toEqual([["/wishlist"], ["/dashboard"]]);
  });
  it("returns field errors and keeps rejected input", async () => {
    const data = form(); data.set("cost", "-1");
    const result = await createWishlistItem(state, data);
    expect(result.status).toBe("error");
    expect(result.values.cost).toBe("-1");
    expect(result.fieldErrors.cost?.length).toBeGreaterThan(0);
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("updates with both owner and record ID in the database operation", async () => {
    expect((await updateWishlistItem("target-a", state, form())).status).toBe("success");
    expect(mocks.updateMany).toHaveBeenCalledWith({ where: { id: "target-a", userId: "account-a" }, data: { name: "Laptop", cost: 1000000, priority: "HIGH" } });
    expect(mocks.revalidate).toHaveBeenCalledWith("/wishlist/target-a/edit");
  });
  it.each(["", "x".repeat(192)])("rejects invalid record ID before writing", async id => {
    expect((await updateWishlistItem(id, state, form())).status).toBe("error");
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("validates updates before writing", async () => {
    const data = form(); data.set("name", " ");
    expect((await updateWishlistItem("target-a", state, data)).fieldErrors.name?.length).toBeGreaterThan(0);
    expect(mocks.updateMany).not.toHaveBeenCalled();
  });
  it("cannot update B's target from A's session", async () => {
    mocks.updateMany.mockImplementation(async ({ where }) => ({ count: where.userId === "account-b" ? 1 : 0 }));
    expect((await updateWishlistItem("target-b", state, form())).status).toBe("error");
    expect(mocks.revalidate).not.toHaveBeenCalled();
    mocks.requireUser.mockResolvedValue({ id: "account-b" });
    expect((await updateWishlistItem("target-b", state, form())).status).toBe("success");
  });
  it("requires explicit deletion confirmation", async () => {
    expect((await deleteWishlistItem("target-a", deleteState, new FormData())).status).toBe("error");
    expect(mocks.deleteMany).not.toHaveBeenCalled();
  });
  it("deletes only the owned target then redirects outside the error handler", async () => {
    await expect(deleteWishlistItem("target-a", deleteState, form())).rejects.toThrow("REDIRECT:/wishlist?deleted=1");
    expect(mocks.deleteMany).toHaveBeenCalledWith({ where: { id: "target-a", userId: "account-a" } });
    expect(mocks.revalidate).toHaveBeenCalledWith("/wishlist/target-a/edit");
  });
  it("does not delete B's target from A's session", async () => {
    mocks.deleteMany.mockResolvedValue({ count: 0 });
    expect((await deleteWishlistItem("target-b", deleteState, form())).status).toBe("error");
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
  it.each(["create", "update", "delete"])("blocks direct unauthenticated %s requests", async operation => {
    mocks.requireUser.mockRejectedValue(new Error("REDIRECT:/login"));
    const request = operation === "create" ? createWishlistItem(state, form()) : operation === "update" ? updateWishlistItem("id", state, form()) : deleteWishlistItem("id", deleteState, form());
    await expect(request).rejects.toThrow("REDIRECT:/login");
    expect(mocks.create).not.toHaveBeenCalled(); expect(mocks.updateMany).not.toHaveBeenCalled(); expect(mocks.deleteMany).not.toHaveBeenCalled();
  });
  it.each(["create", "update", "delete"])("sanitizes %s database errors", async operation => {
    mocks.create.mockRejectedValue(new Error("PRIVATE_DATABASE_DETAILS"));
    mocks.updateMany.mockRejectedValue(new Error("PRIVATE_DATABASE_DETAILS"));
    mocks.deleteMany.mockRejectedValue(new Error("PRIVATE_DATABASE_DETAILS"));
    const result = operation === "create" ? await createWishlistItem(state, form()) : operation === "update" ? await updateWishlistItem("id", state, form()) : await deleteWishlistItem("id", deleteState, form());
    expect(result.status).toBe("error");
    expect(JSON.stringify(result)).not.toContain("PRIVATE_DATABASE_DETAILS");
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
