import "server-only";

import { prisma } from "./prisma";
import {
  transactionDateRange,
  transactionFilterSchema,
  type TransactionFilters,
} from "./transaction-filters";

export async function getTransaction(userId: string, id: string) {
  return prisma.transaction.findFirst({
    where: { id, userId },
    select: {
      id: true,
      date: true,
      description: true,
      category: true,
      type: true,
      amount: true,
    },
  });
}

export async function getTransactions(userId: string, input: Partial<TransactionFilters> = {}) {
  const filters = transactionFilterSchema.parse(input);
  return prisma.transaction.findMany({
    where: {
      userId,
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.from || filters.to ? { date: transactionDateRange(filters) } : {}),
    },
    orderBy: [{ date: "desc" }, { id: "desc" }],
    select: {
      id: true,
      date: true,
      description: true,
      category: true,
      type: true,
      amount: true,
    },
  });
}
