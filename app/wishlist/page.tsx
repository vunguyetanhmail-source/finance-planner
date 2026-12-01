import Link from "next/link";
import { connection } from "next/server";
import { requireUser } from "../../lib/dal";
import { getDashboardSummary } from "../../lib/dashboard";
import { getWishlistItems } from "../../lib/wishlist";
import { priorityLabels } from "../../lib/wishlist-options";
import { calculateWishlistProgress } from "../../lib/wishlist-progress";
import UserMenu from "../auth/user-menu";
import DeleteWishlistItem from "./delete-wishlist-item";
import WishlistForm from "./wishlist-form";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const percentage = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 });

export default async function WishlistPage({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  await connection();
  const user = await requireUser();
  const [items, summary, params] = await Promise.all([getWishlistItems(user.id), getDashboardSummary(user.id), searchParams]);
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        <header className="space-y-3">
          <UserMenu name={user.name} />
          <Link href="/dashboard" className="inline-block rounded font-medium text-blue-700 underline focus-visible:outline-2 focus-visible:outline-offset-4">Về tổng quan</Link>
          <h1 className="text-3xl font-bold">Wishlist</h1>
          <p className="text-slate-600">Theo dõi những mục tiêu cậu muốn mua hoặc tiết kiệm.</p>
        </header>
        <section aria-labelledby="wishlist-balance" className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 id="wishlist-balance" className="font-medium">Số dư hiện tại: <span className="tabular-nums">{money.format(summary.balance)}</span></h2>
          <p className="mt-2 text-sm text-slate-600">Mỗi mục tiêu dùng toàn bộ số dư từ các giao dịch của cậu để tính tiến độ. Số dư âm cho tiến độ 0%; đạt giá mục tiêu cho tiến độ 100%.</p>
        </section>
        <WishlistForm />
        {params.deleted === "1" ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">Đã xóa mục tiêu.</p> : null}
        <section aria-labelledby="wishlist-list-title" className="space-y-4">
          <h2 id="wishlist-list-title" className="text-xl font-semibold">Mục tiêu của cậu ({items.length})</h2>
          {items.length === 0 ? <p className="rounded-xl border border-slate-200 bg-white p-6">Chưa có mục tiêu nào. Hãy thêm mục tiêu đầu tiên ở trên.</p> : (
            <ul className="grid gap-5 md:grid-cols-2">
              {items.map(item => {
                const progress = calculateWishlistProgress(summary.balance, item.cost);
                const displayed = percentage.format(Math.floor(progress * 10) / 10);
                return (
                  <li key={item.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h3 className="min-w-0 break-words text-lg font-semibold">{item.name}</h3>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-sm">Ưu tiên {priorityLabels[item.priority].toLowerCase()}</span>
                    </div>
                    <p>Giá mục tiêu: <span className="font-medium tabular-nums">{money.format(item.cost)}</span></p>
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Tiến độ: {displayed}%</p>
                      <progress value={progress} max={100} aria-label={`Tiến độ mục tiêu ${item.name}`} className="h-3 w-full accent-blue-700">{displayed}%</progress>
                    </div>
                    <div className="flex flex-wrap items-start gap-4 border-t border-slate-200 pt-4">
                      <Link href={`/wishlist/${encodeURIComponent(item.id)}/edit`} aria-label={`Sửa mục tiêu: ${item.name}`}
                        className="rounded font-medium text-blue-700 underline focus-visible:outline-2 focus-visible:outline-offset-4">Sửa</Link>
                      <DeleteWishlistItem id={item.id} name={item.name} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
