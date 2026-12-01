"use client";

import { useActionState } from "react";
import { priorityLabels } from "../../lib/wishlist-options";
import type { WishlistFormState, WishlistFormValues } from "../../lib/wishlist-validation";
import { createWishlistItem, updateWishlistItem } from "./actions";

const inputStyle = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function WishlistForm({ item }: { item?: { id: string; values: WishlistFormValues } }) {
  const initialState: WishlistFormState = {
    status: "idle", message: "", fieldErrors: {}, revision: "initial",
    values: item?.values ?? { name: "", cost: "", priority: "MEDIUM" },
  };
  const [state, action, pending] = useActionState(item ? updateWishlistItem.bind(null, item.id) : createWishlistItem, initialState);
  const errors = state.fieldErrors;
  return (
    <section aria-labelledby="wishlist-form-title" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id="wishlist-form-title" className="text-xl font-semibold">{item ? "Sửa mục tiêu" : "Thêm mục tiêu"}</h2>
      <form key={state.revision} action={action} noValidate className="mt-5 space-y-4" aria-busy={pending}>
        <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2 disabled:opacity-60">
          <legend className="sr-only">Thông tin mục tiêu</legend>
          <div className="sm:col-span-2">
            <label htmlFor="wishlist-name" className="text-sm font-medium">Tên mục tiêu</label>
            <input id="wishlist-name" name="name" required maxLength={120} defaultValue={state.values.name}
              aria-invalid={Boolean(errors.name?.length)} aria-describedby={errors.name?.length ? "wishlist-name-error" : undefined} className={inputStyle} />
            {errors.name?.length ? <p id="wishlist-name-error" className="mt-1 text-sm text-red-700">{errors.name[0]}</p> : null}
          </div>
          <div>
            <label htmlFor="wishlist-cost" className="text-sm font-medium">Giá mục tiêu (VND)</label>
            <input id="wishlist-cost" name="cost" type="number" inputMode="numeric" min={1} max={2147483647} step={1} required
              defaultValue={state.values.cost} aria-invalid={Boolean(errors.cost?.length)}
              aria-describedby="wishlist-cost-hint wishlist-cost-error" className={inputStyle} />
            <p id="wishlist-cost-hint" className="mt-1 text-sm text-slate-600">Nhập số nguyên dương, ví dụ: 1000000.</p>
            <p id="wishlist-cost-error" className="mt-1 text-sm text-red-700">{errors.cost?.[0]}</p>
          </div>
          <div>
            <label htmlFor="wishlist-priority" className="text-sm font-medium">Mức ưu tiên</label>
            <select id="wishlist-priority" name="priority" required defaultValue={state.values.priority}
              aria-invalid={Boolean(errors.priority?.length)} aria-describedby={errors.priority?.length ? "wishlist-priority-error" : undefined} className={inputStyle}>
              {Object.entries(priorityLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            {errors.priority?.length ? <p id="wishlist-priority-error" className="mt-1 text-sm text-red-700">{errors.priority[0]}</p> : null}
          </div>
          <button className="w-fit rounded-lg bg-blue-700 px-4 py-2 font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-wait" type="submit">
            {pending ? "Đang lưu…" : item ? "Lưu thay đổi" : "Thêm mục tiêu"}
          </button>
        </fieldset>
      </form>
      {pending ? <p role="status" className="mt-3 text-sm text-slate-600">Đang lưu mục tiêu…</p> : state.message ? (
        <p role={state.status === "error" ? "alert" : "status"} className={`mt-3 text-sm ${state.status === "error" ? "text-red-700" : "text-emerald-700"}`}>{state.message}</p>
      ) : null}
    </section>
  );
}
