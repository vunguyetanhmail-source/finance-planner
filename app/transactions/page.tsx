import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { categoryLabels, typeLabels } from "../../lib/transaction-options";
import { prisma } from "../../lib/prisma";
import { getTransactions } from "../../lib/transactions";
import { parseTransactionFilters, type TransactionSearchParams } from "../../lib/transaction-filters";
import DeleteTransaction from "./delete-transaction";
import TransactionForm from "./transaction-form";
import TransactionFiltersForm from "./transaction-filters";

const moneyFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export default async function TransactionsPage({
  searchParams,
}: { searchParams: Promise<TransactionSearchParams> }) {
  // FP2 uses seeded data locally. FP3 will replace this with session access.
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  await connection();

  const params = await searchParams;
  const filters = parseTransactionFilters(params);

  const user = await prisma.user.findUnique({
    where: { email: "demo@finance-planner.example" },
    select: { id: true },
  });

  // Invalid URLs never silently widen the query to all transactions.
  const transactions = user && filters.success ? await getTransactions(user.id, filters.data) : [];
  const filtering = filters.success && Object.values(filters.data).some(Boolean);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-3">
          <Link
            href="/dashboard"
            className="inline-block rounded text-sm font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Về tổng quan
          </Link>
          <h1 className="text-3xl font-bold">Danh sách giao dịch</h1>
          <p className="text-slate-600">
            Dữ liệu demo · {filtering ? "Đang áp dụng bộ lọc" : "Danh sách giao dịch"} · Ngày mới nhất trước
          </p>
        </header>

        {user ? <TransactionForm defaultDate={today} /> : null}

        <TransactionFiltersForm key={JSON.stringify(filters.values)} values={filters.values} errors={filters.fieldErrors} />

        {params.deleted === "1" ? (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">Đã xóa giao dịch.</p>
        ) : null}

        {!user ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6">
            Chưa có người dùng demo. Hãy chạy seed trong development rồi tải lại trang.
          </p>
        ) : !filters.success ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-white p-6 text-red-700">
            Bộ lọc không hợp lệ. Hãy sửa các ô được đánh dấu hoặc chọn Xóa bộ lọc.
          </p>
        ) : transactions.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6">
            {filtering ? "Không có giao dịch khớp bộ lọc." : "Chưa có giao dịch nào."}
          </p>
        ) : (
          <div
            role="region"
            aria-label="Bảng giao dịch, cuộn ngang trên màn hình nhỏ"
            tabIndex={0}
            className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
          >
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="px-5 py-4 text-left font-medium">
                {filtering ? "Kết quả lọc" : "Tổng cộng"}: {transactions.length} giao dịch
              </caption>
              <thead className="border-y border-slate-200 bg-slate-100">
                <tr>
                  <th scope="col" className="px-5 py-3">Ngày</th>
                  <th scope="col" className="px-5 py-3">Mô tả</th>
                  <th scope="col" className="px-5 py-3">Danh mục</th>
                  <th scope="col" className="px-5 py-3">Loại</th>
                  <th scope="col" className="px-5 py-3 text-right">Số tiền</th>
                  <th scope="col" className="px-5 py-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className="align-top">
                    <td className="whitespace-nowrap px-5 py-4">
                      <time dateTime={transaction.date.toISOString()}>
                        {dateFormatter.format(transaction.date)}
                      </time>
                    </td>
                    <td className="max-w-xs break-words px-5 py-4">
                      {transaction.description}
                    </td>
                    <td className="px-5 py-4">{categoryLabels[transaction.category]}</td>
                    <td className="px-5 py-4">{typeLabels[transaction.type]}</td>
                    <td
                      className={`whitespace-nowrap px-5 py-4 text-right font-medium tabular-nums ${
                        transaction.type === "INCOME" ? "text-emerald-700" : "text-red-700"
                      }`}
                    >
                      {transaction.type === "INCOME" ? "+" : "−"}
                      {moneyFormatter.format(transaction.amount)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-start gap-4">
                        <Link
                          href={`/transactions/${encodeURIComponent(transaction.id)}/edit`}
                          aria-label={`Sửa giao dịch: ${transaction.description}`}
                          className="rounded font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
                        >
                          Sửa
                        </Link>
                        <DeleteTransaction id={transaction.id} description={transaction.description} filters={filters.data} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
