import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-3xl font-bold">Finance Planner</h1>

      <p className="text-center">
        Quản lý thu chi và theo dõi mục tiêu tiết kiệm cá nhân.
      </p>
      <nav aria-label="Tài khoản" className="flex flex-wrap justify-center gap-4">
        <Link href="/login" className="rounded-lg bg-blue-700 px-5 py-3 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2">Đăng nhập</Link>
        <Link href="/register" className="rounded-lg border border-slate-400 px-5 py-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2">Tạo tài khoản</Link>
        <Link href="/dashboard" className="rounded-lg px-5 py-3 font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2">Tổng quan</Link>
      </nav>
    </main>
  );
}
