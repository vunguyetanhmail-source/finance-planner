import "server-only";
import { prisma } from "./prisma";
import { getVietnamMonth, summarizeMonthlyExpenses, type MonthlyExpenses } from "./monthly-expenses";

export async function getMonthlyExpenses(userId: string, now: Date): Promise<MonthlyExpenses> {
  const period = getVietnamMonth(now);
  const groups = await prisma.transaction.groupBy({
    by: ["category"],
    where: { userId, type: "EXPENSE", date: { gte: period.start, lt: period.end } },
    _sum: { amount: true },
  });
  const summary = summarizeMonthlyExpenses(groups.map(group => ({
    category: group.category, amount: group._sum.amount ?? 0,
  })));
  return { label: period.label, ...summary };
}
