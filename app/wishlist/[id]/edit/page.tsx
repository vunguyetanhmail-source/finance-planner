import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requireUser } from "../../../../lib/dal";
import { getWishlistItem } from "../../../../lib/wishlist";
import { wishlistIdSchema } from "../../../../lib/wishlist-validation";
import WishlistForm from "../../wishlist-form";

export default async function EditWishlistPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const user = await requireUser();
  const { id } = await params;
  if (!wishlistIdSchema.safeParse(id).success) notFound();
  const item = await getWishlistItem(user.id, id);
  if (!item) notFound();
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/wishlist" className="inline-block rounded font-medium text-blue-700 underline focus-visible:outline-2 focus-visible:outline-offset-4">Về Wishlist</Link>
        <h1 className="text-3xl font-bold">Chỉnh sửa mục tiêu</h1>
        <WishlistForm key={item.id} item={{ id: item.id, values: { name: item.name, cost: String(item.cost), priority: item.priority } }} />
      </div>
    </main>
  );
}
