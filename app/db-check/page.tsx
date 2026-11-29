import { connection } from "next/server";
import { notFound } from "next/navigation";
import { prisma } from "../../lib/prisma";

export default async function DatabaseCheckPage() {
  // Trang kiểm tra chỉ dùng khi chạy npm run dev.
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  await connection();

  const userCount = await prisma.user.count();

  return (
    <main className="p-8">
      <h1>Kết nối database thành công</h1>
      <p>Số người dùng hiện có: {userCount}</p>
    </main>
  );
}