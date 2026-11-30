import { z } from "zod";

import { Category, TransactionType } from "../generated/prisma/enums";

// PostgreSQL Int is signed 32-bit; reject overflow before writing to Prisma.
export const MAX_TRANSACTION_AMOUNT = 2_147_483_647;

export const transactionIdSchema = z.string().min(1).max(191);

export type DeleteTransactionState = {
  status: "idle" | "error";
  message: string;
};

export const transactionSchema = z.object({
  type: z.enum(TransactionType, { error: "Hãy chọn loại thu nhập hoặc chi tiêu." }),
  amount: z.coerce
    .number({ error: "Số tiền phải là một số hợp lệ." })
    .int({ error: "Số tiền phải là số nguyên VND." })
    .positive({ error: "Số tiền phải lớn hơn 0." })
    .max(MAX_TRANSACTION_AMOUNT, { error: "Số tiền tối đa là 2.147.483.647đ." }),
  description: z
    .string({ error: "Hãy nhập mô tả." })
    .trim()
    .min(1, { error: "Hãy nhập mô tả." })
    .max(120, { error: "Mô tả tối đa 120 ký tự." }),
  category: z.enum(Category, { error: "Hãy chọn danh mục hợp lệ." }),
  date: z.iso
    .date({ error: "Hãy chọn ngày hợp lệ." })
    .transform((value) => new Date(`${value}T00:00:00+07:00`)),
});

export type TransactionFormValues = {
  type: string;
  amount: string;
  description: string;
  category: string;
  date: string;
};

export type TransactionFormState = {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors: Partial<Record<keyof TransactionFormValues, string[]>>;
  values: TransactionFormValues;
  revision: string;
};
