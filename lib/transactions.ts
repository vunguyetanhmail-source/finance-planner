import "server-only";

import { prisma } from "./prisma";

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

export async function getTransactions(userId: string) {
  return prisma.transaction.findMany({
    where: { userId },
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
