import "server-only";

import { prisma } from "./prisma";
import { getExpenseHistoryPeriods, summarizeExpenseHistory, type ExpenseHistory } from "./expense-history";

// The caller must authenticate and supply the session user's ID, as with the other dashboard queries.
export async function getExpenseHistory(userId: string, now: Date): Promise<ExpenseHistory> {
  const periods = getExpenseHistoryPeriods(now);
  const groups = await prisma.transaction.groupBy({
    by: ["date"],
    where: {
      userId, type: "EXPENSE",
      date: { gte: periods[0].start, lt: periods[5].end },
    },
    _sum: { amount: true },
  });
  // One bounded query; only dates and aggregate amounts leave the data layer.
  return summarizeExpenseHistory(groups.map(group => ({
    date: group.date, amount: group._sum.amount ?? 0,
  })), now);
}
