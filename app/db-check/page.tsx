import { connection } from "next/server";
import { notFound } from "next/navigation";
import { requireUser } from "../../lib/dal";
import { prisma } from "../../lib/prisma";

export default async function DatabaseCheckPage() {
  // Trang kiểm tra chỉ dùng khi chạy npm run dev.
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  await connection();

  const user = await requireUser();
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { id: true } });

  return (
    <main className="p-8">
      <h1>Kết nối database thành công</h1>
      <p>Tài khoản hiện tại: {account ? "Đã kết nối" : "Không tìm thấy"}</p>
    </main>
  );
}