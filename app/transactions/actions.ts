"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "../../lib/dal";
import { prisma } from "../../lib/prisma";
import { parseTransactionFilters, transactionListUrl } from "../../lib/transaction-filters";
import {
  transactionIdSchema,
  transactionSchema,
  type DeleteTransactionState,
  type TransactionFormState,
  type TransactionFormValues,
} from "../../lib/transaction-validation";

function readTransactionValues(formData: FormData): TransactionFormValues {
  const readString = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };

  return {
    type: readString("type"),
    amount: readString("amount"),
    description: readString("description"),
    category: readString("category"),
    date: readString("date"),
  };
}

export async function deleteTransaction(
  id: string,
  _previousState: DeleteTransactionState,
  formData: FormData,
): Promise<DeleteTransactionState> {
  const user = await requireUser();
  const parsedId = transactionIdSchema.safeParse(id);
  if (!parsedId.success) {
    return { status: "error", message: "Giao dịch không hợp lệ." };
  }

  const readFilter = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const filters = parseTransactionFilters({
    type: readFilter("type"), category: readFilter("category"),
    from: readFilter("from"), to: readFilter("to"),
  });
  if (!filters.success) {
    return { status: "error", message: "Bộ lọc không hợp lệ. Hãy tải lại danh sách trước khi xóa." };
  }

  try {

    // The database checks ownership atomically; client userId is never trusted.
    const deleted = await prisma.transaction.deleteMany({
      where: { id: parsedId.data, userId: user.id },
    });
    if (deleted.count !== 1) {
      return { status: "error", message: "Không tìm thấy giao dịch để xóa." };
    }
  } catch {
    return { status: "error", message: "Không thể xóa giao dịch lúc này. Cậu hãy thử lại sau." };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/wishlist");
  revalidatePath(`/transactions/${encodeURIComponent(parsedId.data)}/edit`);
  // redirect throws a framework control-flow exception, so keep it outside catch.
  redirect(transactionListUrl(filters.data, true));
}

export async function createTransaction(
  _previousState: TransactionFormState,
  formData: FormData,
): Promise<TransactionFormState> {
  const user = await requireUser();
  const values = readTransactionValues(formData);
  const failedState: TransactionFormState = {
    status: "error",
    message: "",
    fieldErrors: {},
    values,
    revision: randomUUID(),
  };

  try {
    // The server chooses the owner. Never read userId from the submitted form.

    const result = transactionSchema.safeParse(values);

    if (!result.success) {
      return {
        ...failedState,
        message: "Chưa lưu giao dịch. Hãy kiểm tra các ô bên dưới.",
        fieldErrors: z.flattenError(result.error).fieldErrors,
      };
    }

    await prisma.transaction.create({
      data: { ...result.data, userId: user.id },
    });
  } catch {
    return {
      ...failedState,
      message: "Không thể lưu giao dịch lúc này. Cậu hãy thử lại sau.",
    };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/wishlist");

  return {
    status: "success",
    message: "Đã thêm giao dịch.",
    fieldErrors: {},
    values: {
      type: "EXPENSE",
      amount: "",
      description: "",
      category: "FOOD",
      date: values.date,
    },
    revision: randomUUID(),
  };
}

export async function updateTransaction(
  id: string,
  _previousState: TransactionFormState,
  formData: FormData,
): Promise<TransactionFormState> {
  const user = await requireUser();
  const values = readTransactionValues(formData);
  const failedState: TransactionFormState = {
    status: "error",
    message: "",
    fieldErrors: {},
    values,
    revision: randomUUID(),
  };

  try {

    const parsedId = transactionIdSchema.safeParse(id);

    if (!parsedId.success) {
      return { ...failedState, message: "Giao dịch không hợp lệ." };
    }

    const result = transactionSchema.safeParse(values);

    if (!result.success) {
      return {
        ...failedState,
        message: "Chưa lưu thay đổi. Hãy kiểm tra các ô bên dưới.",
        fieldErrors: z.flattenError(result.error).fieldErrors,
      };
    }

    // Ownership is checked in the write itself, not in a separate earlier lookup.
    const updated = await prisma.transaction.updateMany({
      where: { id: parsedId.data, userId: user.id },
      data: result.data,
    });

    if (updated.count !== 1) {
      return { ...failedState, message: "Không tìm thấy giao dịch để cập nhật." };
    }
  } catch {
    return {
      ...failedState,
      message: "Không thể cập nhật giao dịch lúc này. Cậu hãy thử lại sau.",
    };
  }

  revalidatePath("/transactions");
  revalidatePath("/dashboard");
  revalidatePath("/wishlist");
  revalidatePath(`/transactions/${encodeURIComponent(id)}/edit`);

  return {
    status: "success",
    message: "Đã cập nhật giao dịch.",
    fieldErrors: {},
    values,
    revision: randomUUID(),
  };
}
