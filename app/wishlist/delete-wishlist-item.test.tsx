// @vitest-environment jsdom

import { createElement } from "react";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DeleteWishlistState } from "../../lib/wishlist-validation";

// Keep React hooks, form submission and DOM events real; only replace the server boundary.
const mocks = vi.hoisted(() => ({
  deleteItem: vi.fn<(id: string, previous: DeleteWishlistState, form: FormData) => Promise<DeleteWishlistState>>(),
}));
vi.mock("./actions", () => ({ deleteWishlistItem: mocks.deleteItem }));

import DeleteWishlistItem from "./delete-wishlist-item";

const item = { id: "goal-laptop", name: "Laptop học tập" };
const failed: DeleteWishlistState = {
  status: "error", message: "Không xóa được mục tiêu lúc này. Hãy thử lại sau.",
};

beforeEach(() => {
  mocks.deleteItem.mockReset();
  mocks.deleteItem.mockResolvedValue(failed);
});
// Vitest globals are disabled, so register RTL cleanup explicitly.
afterEach(cleanup);

describe("Wishlist deletion through user interactions (RTL)", () => {
  it("requires explicit confirmation before calling the server action", async () => {
    const user = userEvent.setup();
    render(createElement(DeleteWishlistItem, item));
    expect(screen.queryByRole("button", { name: "Xác nhận xóa" })).toBeNull();
    expect(mocks.deleteItem).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: `Xóa mục tiêu: ${item.name}` }));

    expect(screen.getByText(`Xóa mục tiêu “${item.name}”?`)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Xác nhận xóa" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hủy" })).toBeTruthy();
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("cancels confirmation and restores the delete button without submitting", async () => {
    const user = userEvent.setup();
    render(createElement(DeleteWishlistItem, item));
    await user.click(screen.getByRole("button", { name: `Xóa mục tiêu: ${item.name}` }));
    await user.click(screen.getByRole("button", { name: "Hủy" }));

    expect(screen.getByRole("button", { name: `Xóa mục tiêu: ${item.name}` })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Xác nhận xóa" })).toBeNull();
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("allows opening and cancelling with the keyboard", async () => {
    const user = userEvent.setup();
    render(createElement(DeleteWishlistItem, item));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: `Xóa mục tiêu: ${item.name}` }));
    await user.keyboard("{Enter}");
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Xác nhận xóa" }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Hủy" }));
    await user.keyboard("{Enter}");

    expect(screen.getByRole("button", { name: `Xóa mục tiêu: ${item.name}` })).toBeTruthy();
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("submits the correct goal and confirmation once, locking both buttons while pending", async () => {
    const user = userEvent.setup();
    const pending = Promise.withResolvers<DeleteWishlistState>();
    mocks.deleteItem.mockReturnValueOnce(pending.promise);
    render(createElement(DeleteWishlistItem, item));
    await user.click(screen.getByRole("button", { name: `Xóa mục tiêu: ${item.name}` }));

    try {
      await user.click(screen.getByRole("button", { name: "Xác nhận xóa" }));
      const deleting = await screen.findByRole<HTMLButtonElement>("button", { name: "Đang xóa…" });
      const cancel = screen.getByRole<HTMLButtonElement>("button", { name: "Hủy" });
      expect(deleting.disabled).toBe(true);
      expect(cancel.disabled).toBe(true);
      expect(mocks.deleteItem).toHaveBeenCalledTimes(1);

      const [id, previous, form] = mocks.deleteItem.mock.calls[0];
      expect(id).toBe(item.id);
      expect(previous).toEqual({ status: "idle", message: "" });
      expect(form.get("confirm")).toBe("yes");

      await user.click(deleting);
      await user.click(cancel);
      expect(mocks.deleteItem).toHaveBeenCalledTimes(1);
      expect(screen.getByText(`Xóa mục tiêu “${item.name}”?`)).toBeTruthy();
    } finally {
      await act(async () => pending.resolve(failed));
    }
    await waitFor(() => {
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "Xác nhận xóa" }).disabled).toBe(false);
      expect(screen.getByRole<HTMLButtonElement>("button", { name: "Hủy" }).disabled).toBe(false);
    });
  });

  it("announces a server error and lets the user retry", async () => {
    const user = userEvent.setup();
    render(createElement(DeleteWishlistItem, item));
    await user.click(screen.getByRole("button", { name: `Xóa mục tiêu: ${item.name}` }));
    await user.click(screen.getByRole("button", { name: "Xác nhận xóa" }));

    expect((await screen.findByRole("alert")).textContent).toBe(failed.message);
    await waitFor(() => expect(screen.getByRole<HTMLButtonElement>("button", { name: "Xác nhận xóa" }).disabled).toBe(false));
    await user.click(screen.getByRole("button", { name: "Xác nhận xóa" }));

    await waitFor(() => expect(mocks.deleteItem).toHaveBeenCalledTimes(2));
    const [id, previous, form] = mocks.deleteItem.mock.calls[1];
    expect(id).toBe(item.id);
    expect(previous).toEqual(failed);
    expect(form.get("confirm")).toBe("yes");
    expect((await screen.findByRole("alert")).textContent).toBe(failed.message);
  });
});
