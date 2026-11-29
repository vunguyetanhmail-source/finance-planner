import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  type Prisma,
} from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Thiếu DATABASE_URL.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function main() {
  const user = await prisma.user.upsert({
    where: { email: "demo@finance-planner.example" },
    update: {},
    create: {
      name: "Người dùng demo",
      email: "demo@finance-planner.example",
    },
  });

  const categories = [
    "FOOD",
    "TRANSPORT",
    "ENTERTAINMENT",
    "SHOPPING",
    "BILLS",
  ] as const;

  const ids = Array.from(
    { length: 30 },
    (_, index) => `fp1-demo-tx-${index + 1}`,
  );

  await prisma.$transaction(
    ids.map((id, index) => {
      const isIncome = index % 10 === 0;

      const data: Prisma.TransactionUncheckedCreateInput = {
        userId: user.id,
        type: isIncome ? "INCOME" : "EXPENSE",
        amount: isIncome
          ? 3_000_000
          : 50_000 + (index % 5) * 10_000,
        description: isIncome
          ? `Thu nhập mẫu ${index + 1}`
          : `Chi tiêu mẫu ${index + 1}`,
        category: isIncome
          ? "SALARY"
          : categories[index % categories.length],
        date: new Date(Date.UTC(2026, 10, index + 1, 5)),
      };

      return prisma.transaction.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      });
    }),
  );

  // Đọc lại chính các bản ghi vừa seed để kiểm tra.
  const summary = await prisma.transaction.groupBy({
    by: ["type"],
    where: {
      userId: user.id,
      id: { in: ids },
    },
    _count: { _all: true },
    _sum: { amount: true },
  });

  console.table(
    summary.map((row) => ({
      type: row.type,
      count: row._count._all,
      total: row._sum.amount ?? 0,
    })),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });