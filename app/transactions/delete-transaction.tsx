"use client";

import { useActionState, useState } from "react";

import type { TransactionFilters } from "../../lib/transaction-filters";
import type { DeleteTransactionState } from "../../lib/transaction-validation";
import { deleteTransaction } from "./actions";

const initialState: DeleteTransactionState = { status: "idle", message: "" };
const focusClass = "rounded focus-visible:outline-2 focus-visible:outline-offset-4";

export default function DeleteTransaction({
  id, description, filters,
}: { id: string; description: string; filters: TransactionFilters }) {
  const [confirming, setConfirming] = useState(false);
  const [state, formAction, pending] = useActionState(
    deleteTransaction.bind(null, id), initialState,
  );

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        aria-label={`Xóa giao dịch: ${description}`}
        className={`${focusClass} font-medium text-red-700 underline underline-offset-4`}
      >
        Xóa
      </button>
    );
  }

  return (
    <form action={formAction} className="min-w-48 space-y-2">
      {Object.entries(filters).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <p className="text-sm">Xóa “{description}”? Thao tác này không thể hoàn tác.</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          aria-label={`Xác nhận xóa giao dịch: ${description}`}
          className={`${focusClass} bg-red-700 px-3 py-2 font-medium text-white hover:bg-red-800 disabled:cursor-wait disabled:opacity-60`}
        >
          {pending ? "Đang xóa…" : "Xác nhận xóa"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => setConfirming(false)}
          className={`${focusClass} px-2 py-2 underline disabled:opacity-60`}
        >
          Hủy
        </button>
      </div>
      {pending ? <p role="status">Đang xóa giao dịch…</p> : state.message ? (
        <p role="alert" className="text-sm text-red-700">{state.message}</p>
      ) : null}
    </form>
  );
}
