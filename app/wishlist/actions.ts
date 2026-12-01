"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "../../lib/dal";
import { prisma } from "../../lib/prisma";
import {
  deleteWishlistSchema, wishlistIdSchema, wishlistSchema,
  type DeleteWishlistState, type WishlistFormState, type WishlistFormValues,
} from "../../lib/wishlist-validation";

function readValues(form: FormData): WishlistFormValues {
  const read = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  return { name: read("name"), cost: read("cost"), priority: read("priority") };
}

function errorState(values: WishlistFormValues): WishlistFormState {
  return { status: "error", message: "", values, fieldErrors: {}, revision: randomUUID() };
}

function refreshWishlist(id?: string) {
  revalidatePath("/wishlist");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/wishlist/${encodeURIComponent(id)}/edit`);
}

export async function createWishlistItem(_previous: WishlistFormState, form: FormData): Promise<WishlistFormState> {
  const user = await requireUser();
  const values = readValues(form);
  const failed = errorState(values);
  const parsed = wishlistSchema.safeParse(values);
  if (!parsed.success) {
    return { ...failed, message: "Chưa lưu mục tiêu. Hãy kiểm tra các ô bên dưới.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  try {
    await prisma.wishlistItem.create({ data: { ...parsed.data, userId: user.id } });
  } catch {
    return { ...failed, message: "Không thêm được mục tiêu lúc này. Hãy thử lại sau." };
  }
  refreshWishlist();
  return {
    status: "success", message: "Đã thêm mục tiêu.", fieldErrors: {},
    values: { name: "", cost: "", priority: "MEDIUM" }, revision: randomUUID(),
  };
}

export async function updateWishlistItem(id: string, _previous: WishlistFormState, form: FormData): Promise<WishlistFormState> {
  const user = await requireUser();
  const values = readValues(form);
  const failed = errorState(values);
  const parsedId = wishlistIdSchema.safeParse(id);
  if (!parsedId.success) return { ...failed, message: "Mục tiêu không hợp lệ." };
  const parsed = wishlistSchema.safeParse(values);
  if (!parsed.success) {
    return { ...failed, message: "Chưa lưu thay đổi. Hãy kiểm tra các ô bên dưới.", fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }
  try {
    const updated = await prisma.wishlistItem.updateMany({
      where: { id: parsedId.data, userId: user.id }, data: parsed.data,
    });
    if (updated.count !== 1) return { ...failed, message: "Không tìm thấy mục tiêu để cập nhật." };
  } catch {
    return { ...failed, message: "Không cập nhật được mục tiêu lúc này. Hãy thử lại sau." };
  }
  refreshWishlist(parsedId.data);
  return { status: "success", message: "Đã cập nhật mục tiêu.", values, fieldErrors: {}, revision: randomUUID() };
}

export async function deleteWishlistItem(id: string, _previous: DeleteWishlistState, form: FormData): Promise<DeleteWishlistState> {
  const user = await requireUser();
  const parsed = deleteWishlistSchema.safeParse({ id, confirm: form.get("confirm") });
  if (!parsed.success) return { status: "error", message: "Hãy xác nhận mục tiêu cần xóa." };
  try {
    const deleted = await prisma.wishlistItem.deleteMany({ where: { id: parsed.data.id, userId: user.id } });
    if (deleted.count !== 1) return { status: "error", message: "Không tìm thấy mục tiêu để xóa." };
  } catch {
    return { status: "error", message: "Không xóa được mục tiêu lúc này. Hãy thử lại sau." };
  }
  refreshWishlist(parsed.data.id);
  redirect("/wishlist?deleted=1");
}
