import { z } from "zod";

import { Category, TransactionType } from "../generated/prisma/enums";

export type TransactionSearchParams = Record<string, string | string[] | undefined>;

const filterDateSchema = z.string({ error: "Mỗi bộ lọc chỉ được xuất hiện một lần." })
  .refine((value) => value === "" || z.iso.date().safeParse(value).success, {
    error: "Ngày phải hợp lệ và có dạng YYYY-MM-DD.",
  });

export const transactionFilterSchema = z.object({
  type: z.enum(["", ...Object.values(TransactionType)], {
    error: "Hãy chọn một loại giao dịch hợp lệ.",
  }).default(""),
  category: z.enum(["", ...Object.values(Category)], {
    error: "Hãy chọn một danh mục hợp lệ.",
  }).default(""),
  from: filterDateSchema.default(""),
  to: filterDateSchema.default(""),
}).superRefine((values, context) => {
  if (values.from && values.to && values.from > values.to) {
    context.addIssue({
      code: "custom",
      path: ["to"],
      message: "Đến ngày phải bằng hoặc sau Từ ngày.",
    });
  }
});

export type TransactionFilters = z.infer<typeof transactionFilterSchema>;
export type TransactionFilterValues = Record<keyof TransactionFilters, string>;
export type TransactionFilterErrors = Partial<Record<keyof TransactionFilters, string[]>>;

export function parseTransactionFilters(params: TransactionSearchParams) {
  // Select known fields explicitly. URL userId/other keys never reach Prisma.
  const input = {
    type: params.type ?? "",
    category: params.category ?? "",
    from: params.from ?? "",
    to: params.to ?? "",
  };
  const values: TransactionFilterValues = {
    type: typeof input.type === "string" ? input.type : "",
    category: typeof input.category === "string" ? input.category : "",
    from: typeof input.from === "string" ? input.from : "",
    to: typeof input.to === "string" ? input.to : "",
  };
  const result = transactionFilterSchema.safeParse(input);

  if (!result.success) {
    return {
      success: false as const,
      values,
      fieldErrors: z.flattenError(result.error).fieldErrors,
    };
  }

  const fieldErrors: TransactionFilterErrors = {};
  return { success: true as const, values, data: result.data, fieldErrors };
}

export function transactionDateRange(filters: TransactionFilters) {
  const gte = filters.from ? new Date(`${filters.from}T00:00:00+07:00`) : undefined;
  const lastDay = filters.to ? new Date(`${filters.to}T00:00:00+07:00`) : undefined;
  // Exclusive next midnight includes the entire final day in Vietnam, not only 00:00.
  const lt = lastDay ? new Date(lastDay.getTime() + 24 * 60 * 60 * 1000) : undefined;
  return { ...(gte ? { gte } : {}), ...(lt ? { lt } : {}) };
}

export function transactionListUrl(filters: TransactionFilters, deleted = false) {
  const values = transactionFilterSchema.parse(filters);
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value) query.set(key, value);
  }
  if (deleted) query.set("deleted", "1");
  const suffix = query.toString();
  return `/transactions${suffix ? `?${suffix}` : ""}`;
}
