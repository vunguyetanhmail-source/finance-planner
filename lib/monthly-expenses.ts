import type { Category } from "../generated/prisma/enums";

export type MonthlyExpenseRow = { category: Category; amount: number; share: number };
export type MonthlyExpenses = { label: string; total: number; rows: MonthlyExpenseRow[] };

export function getVietnamMonth(now: Date) {
  if (!Number.isFinite(now.getTime())) throw new RangeError("A valid date is required.");
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "numeric",
  }).formatToParts(now);
  const year = Number(parts.find(part => part.type === "year")?.value);
  const month = Number(parts.find(part => part.type === "month")?.value);
  // Vietnam is UTC+7. End is exclusive, including across December/January.
  return {
    start: new Date(Date.UTC(year, month - 1, 1, -7)),
    end: new Date(Date.UTC(year, month, 1, -7)),
    label: `Tháng ${month}/${year}`,
  };
}

export function summarizeMonthlyExpenses(groups: { category: Category; amount: number }[]) {
  const positive = groups.filter(group => group.amount > 0);
  const total = positive.reduce((sum, group) => sum + group.amount, 0);
  const rows: MonthlyExpenseRow[] = positive
    .map(group => ({ ...group, share: group.amount / total }))
    .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category));
  return { total, rows };
}
