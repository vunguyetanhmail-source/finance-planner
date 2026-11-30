"use client";

import { useActionState } from "react";

import { categoryLabels, typeLabels } from "../../lib/transaction-options";
import type {
  TransactionFormState,
  TransactionFormValues,
} from "../../lib/transaction-validation";
import { createTransaction, updateTransaction } from "./actions";

const inputClassName =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60";

function FieldError({ id, messages }: { id: string; messages?: string[] }) {
  return messages?.length ? (
    <p id={id} className="mt-1 text-sm text-red-700">
      {messages[0]}
    </p>
  ) : null;
}

type TransactionFormProps = {
  defaultDate: string;
  transaction?: { id: string; values: TransactionFormValues };
};

export default function TransactionForm({ defaultDate, transaction }: TransactionFormProps) {
  const editing = Boolean(transaction);
  const initialState: TransactionFormState = {
    status: "idle",
    message: "",
    fieldErrors: {},
    values: transaction?.values ?? {
      type: "EXPENSE",
      amount: "",
      description: "",
      category: "FOOD",
      date: defaultDate,
    },
    revision: "initial",
  };
  const action = transaction
    ? updateTransaction.bind(null, transaction.id)
    : createTransaction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const errors = state.fieldErrors;

  return (
    <section
      aria-labelledby="transaction-form-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 id="transaction-form-heading" className="text-xl font-semibold">
        {editing ? "Sửa giao dịch" : "Thêm giao dịch"}
      </h2>
      <p className="mt-1 text-sm text-slate-600">
        Nhập số tiền VND nguyên dương, ví dụ: 50000.
      </p>

      {/* Restore submitted values after errors; create clears fields, edit keeps them. */}
      <form key={state.revision} action={formAction} noValidate className="mt-5 space-y-4">
        <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2">
          <legend className="sr-only">Thông tin giao dịch</legend>
          <div>
            <label htmlFor="transaction-type" className="text-sm font-medium">Loại</label>
            <select
              id="transaction-type"
              name="type"
              defaultValue={state.values.type}
              required
              aria-invalid={Boolean(errors.type?.length)}
              aria-describedby={errors.type?.length ? "type-error" : undefined}
              className={inputClassName}
            >
              {Object.entries(typeLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <FieldError id="type-error" messages={errors.type} />
          </div>
          <div>
            <label htmlFor="transaction-amount" className="text-sm font-medium">Số tiền (VND)</label>
            <input
              id="transaction-amount"
              name="amount"
              type="number"
              inputMode="numeric"
              min="1"
              max="2147483647"
              step="1"
              required
              defaultValue={state.values.amount}
              aria-invalid={Boolean(errors.amount?.length)}
              aria-describedby={errors.amount?.length ? "amount-error" : undefined}
              className={inputClassName}
            />
            <FieldError id="amount-error" messages={errors.amount} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="transaction-description" className="text-sm font-medium">Mô tả</label>
            <input
              id="transaction-description"
              name="description"
              type="text"
              required
              maxLength={120}
              defaultValue={state.values.description}
              aria-invalid={Boolean(errors.description?.length)}
              aria-describedby={errors.description?.length ? "description-error" : undefined}
              className={inputClassName}
            />
            <FieldError id="description-error" messages={errors.description} />
          </div>
          <div>
            <label htmlFor="transaction-category" className="text-sm font-medium">Danh mục</label>
            <select
              id="transaction-category"
              name="category"
              required
              defaultValue={state.values.category}
              aria-invalid={Boolean(errors.category?.length)}
              aria-describedby={errors.category?.length ? "category-error" : undefined}
              className={inputClassName}
            >
              {Object.entries(categoryLabels).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <FieldError id="category-error" messages={errors.category} />
          </div>
          <div>
            <label htmlFor="transaction-date" className="text-sm font-medium">Ngày</label>
            <input
              id="transaction-date"
              name="date"
              type="date"
              required
              defaultValue={state.values.date}
              aria-invalid={Boolean(errors.date?.length)}
              aria-describedby={errors.date?.length ? "date-error" : undefined}
              className={inputClassName}
            />
            <FieldError id="date-error" messages={errors.date} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-60">
              {pending ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm giao dịch"}
            </button>
          </div>
        </fieldset>
      </form>
      {pending ? (
        <p role="status" className="mt-3 text-sm text-slate-600">Đang lưu giao dịch…</p>
      ) : state.message ? (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={`mt-3 text-sm ${state.status === "error" ? "text-red-700" : "text-emerald-700"}`}
        >
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
