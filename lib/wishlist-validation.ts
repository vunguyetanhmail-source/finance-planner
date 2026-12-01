import { z } from "zod";
import { Priority } from "../generated/prisma/enums";

export const MAX_WISHLIST_COST = 2_147_483_647;
export const wishlistIdSchema = z.string().min(1).max(191);

export const wishlistSchema = z.object({
  name: z.string().trim().min(1, { error: "Hãy nhập tên mục tiêu." })
    .max(120, { error: "Tên mục tiêu tối đa 120 ký tự." }),
  cost: z.coerce.number({ error: "Hãy nhập giá mục tiêu hợp lệ." })
    .int({ error: "Giá mục tiêu phải là số nguyên VND." })
    .positive({ error: "Giá mục tiêu phải lớn hơn 0." })
    .max(MAX_WISHLIST_COST, { error: "Giá mục tiêu tối đa 2.147.483.647đ." }),
  priority: z.enum(Priority, { error: "Hãy chọn mức ưu tiên hợp lệ." }),
});

export const deleteWishlistSchema = z.object({
  id: wishlistIdSchema,
  confirm: z.literal("yes"),
});

export type WishlistFormValues = { name: string; cost: string; priority: string };
export type WishlistFormState = {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors: Partial<Record<keyof WishlistFormValues, string[]>>;
  values: WishlistFormValues;
  revision: string;
};
export type DeleteWishlistState = { status: "idle" | "error"; message: string };
