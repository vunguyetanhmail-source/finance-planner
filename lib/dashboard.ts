import "server-only";

import { prisma } from "./prisma";

export async function getDashboardSummary(userId: string) {
  const groups = await prisma.transaction.groupBy({
    by: ["type"],
    where: { userId },
    _sum: { amount: true },
    _count: { _all: true },
  });

  const income =
    groups.find((group) => group.type === "INCOME")
      ?._sum.amount ?? 0;

  const expense =
    groups.find((group) => group.type === "EXPENSE")
      ?._sum.amount ?? 0;

  const transactionCount = groups.reduce(
    (total, group) => total + group._count._all,
    0,
  );

  return {
    income,
    expense,
    balance: income - expense,
    transactionCount,
  };
}