"use client";

import { useActionState, useState } from "react";
import type { DeleteWishlistState } from "../../lib/wishlist-validation";
import { deleteWishlistItem } from "./actions";

const initialState: DeleteWishlistState = { status: "idle", message: "" };
const focusStyle = "rounded focus-visible:outline-2 focus-visible:outline-offset-4";

export default function DeleteWishlistItem({ id, name }: { id: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(deleteWishlistItem.bind(null, id), initialState);
  if (!confirming) {
    return <button type="button" onClick={() => setConfirming(true)} aria-label={`Xóa mục tiêu: ${name}`}
      className={`${focusStyle} font-medium text-red-700 underline`}>Xóa</button>;
  }
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="confirm" value="yes" />
      <p className="text-sm">Xóa mục tiêu “{name}”?</p>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className={`${focusStyle} bg-red-700 px-3 py-2 font-medium text-white disabled:opacity-60`}>
          {pending ? "Đang xóa…" : "Xác nhận xóa"}
        </button>
        <button type="button" disabled={pending} onClick={() => setConfirming(false)} className={`${focusStyle} px-2 py-2 underline`}>Hủy</button>
      </div>
      {state.message ? <p role="alert" className="text-sm text-red-700">{state.message}</p> : null}
    </form>
  );
}
