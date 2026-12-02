import UserMenu from "../auth/user-menu";
import Link from "next/link";
import { connection } from "next/server";

import { getDashboardSummary } from "../../lib/dashboard";
import { requireUser } from "../../lib/dal";
import { getMonthlyExpenses } from "../../lib/monthly-expense-data";
import MonthlyExpenseSection from "./monthly-expenses";
import { getExpenseHistory } from "../../lib/expense-history-data";
import ExpenseHistorySection from "./expense-history";

const moneyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export default async function DashboardPage() {
  await connection();
  const user = await requireUser();

  const now = new Date();
  const [summary, monthly, history] = await Promise.all([
    getDashboardSummary(user.id),
    getMonthlyExpenses(user.id, now),
    getExpenseHistory(user.id, now),
  ]);

  const cards = [
    {
      label: "Tổng thu",
      value: moneyFormatter.format(summary.income),
    },
    {
      label: "Tổng chi",
      value: moneyFormatter.format(summary.expense),
    },
    {
      label: "Số dư",
      value: moneyFormatter.format(summary.balance),
    },
    {
      label: "Số giao dịch",
      value: String(summary.transactionCount),
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-2">
          <UserMenu name={user.name} />
          <h1 className="text-3xl font-bold">Finance Planner</h1>
          <nav aria-label="Điều hướng tài chính" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link
              href="/transactions"
              className="inline-block rounded font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              Xem danh sách giao dịch
            </Link>
            <Link href="/wishlist" className="inline-block rounded font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">Xem Wishlist</Link>
          </nav>
          <p className="text-slate-600">
            Tổng quan tài chính · Toàn bộ thời gian
          </p>
        </header>

        <section
          aria-label="Tổng quan tài chính"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {cards.map((card) => (
            <article
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <h2 className="text-sm font-medium text-slate-600">
                {card.label}
              </h2>
              <p className="mt-3 text-2xl font-semibold">
                {card.value}
              </p>
            </article>
          ))}
        </section>
        <MonthlyExpenseSection data={monthly} />
        <ExpenseHistorySection data={history} />
      </div>
    </main>
  );
}
