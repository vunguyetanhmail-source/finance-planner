import { getVietnamMonth } from "./monthly-expenses";

export type ExpenseHistoryRow = {
  key: string;
  label: string;
  amount: number;
  change: number | null;
  changeRate: number | null;
  isCurrent: boolean;
};

export type ExpenseHistory = { rows: ExpenseHistoryRow[]; total: number };

// Reuse the same UTC+7 calendar boundaries as the monthly category chart.
export function getExpenseHistoryPeriods(now: Date) {
  const current = getVietnamMonth(now);
  const calendar = new Date(current.start.getTime() + 7 * 60 * 60 * 1000);
  return Array.from({ length: 6 }, (_, index) => {
    const reference = new Date(Date.UTC(calendar.getUTCFullYear(), calendar.getUTCMonth() - 5 + index, 15));
    const period = getVietnamMonth(reference);
    const key = reference.toISOString().slice(0, 7);
    return { ...period, key, isCurrent: index === 5 };
  });
}

export function summarizeExpenseHistory(
  groups: { date: Date; amount: number }[],
  now: Date,
): ExpenseHistory {
  const periods = getExpenseHistoryPeriods(now);
  const amounts = periods.map(() => 0);
  for (const group of groups) {
    const index = periods.findIndex(period => group.date >= period.start && group.date < period.end);
    if (index !== -1 && group.amount > 0) amounts[index] += group.amount;
  }
  const rows = periods.map((period, index): ExpenseHistoryRow => {
    const previous = index === 0 ? null : amounts[index - 1];
    const amount = amounts[index];
    return {
      key: period.key, label: period.label, isCurrent: period.isCurrent, amount,
      change: previous === null ? null : amount - previous,
      changeRate: previous === null || previous === 0 ? null : (amount - previous) / previous,
    };
  });
  return { rows, total: amounts.reduce((sum, amount) => sum + amount, 0) };
}
