import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { prisma } from "../../../../lib/prisma";
import { getTransaction } from "../../../../lib/transactions";
import { transactionIdSchema } from "../../../../lib/transaction-validation";
import TransactionForm from "../../transaction-form";

export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  await connection();
  const { id } = await params;

  if (!transactionIdSchema.safeParse(id).success) {
    notFound();
  }

  const user = await prisma.user.findUnique({
    where: { email: "demo@finance-planner.example" },
    select: { id: true },
  });

  if (!user) {
    notFound();
  }

  const transaction = await getTransaction(user.id, id);

  // Missing records and records belonging to another user have the same response.
  if (!transaction) {
    notFound();
  }

  const date = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(transaction.date);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-3">
          <Link
            href="/transactions"
            className="inline-block rounded font-medium text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Về danh sách giao dịch
          </Link>
          <h1 className="text-3xl font-bold">Chỉnh sửa giao dịch</h1>
          <p className="text-slate-600">Dữ liệu demo · Thay đổi thông tin rồi chọn Lưu thay đổi.</p>
        </header>
        <TransactionForm
          key={transaction.id}
          defaultDate={date}
          transaction={{
            id: transaction.id,
            values: {
              type: transaction.type,
              amount: String(transaction.amount),
              description: transaction.description,
              category: transaction.category,
              date,
            },
          }}
        />
      </div>
    </main>
  );
}
