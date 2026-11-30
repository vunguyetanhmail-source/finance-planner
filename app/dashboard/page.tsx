import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { getDashboardSummary } from "../../lib/dashboard";
import { prisma } from "../../lib/prisma";

const moneyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export default async function DashboardPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  await connection();

  const user = await prisma.user.findUnique({
    where: { email: "demo@finance-planner.example" },
    select: { id: true },
  });

  if (!user) {
    return <main className="p-8">Chưa có người dùng demo.</main>;
  }

  const summary = await getDashboardSummary(user.id);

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
          <h1 className="text-3xl font-bold">Finance Planner</h1>
          <Link
            href="/transactions"
            className="inline-block rounded font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Xem danh sách giao dịch
          </Link>
          <p className="text-slate-600">
            Tổng quan tài chính · Dữ liệu demo · Toàn bộ thời gian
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
      </div>
    </main>
  );
}
