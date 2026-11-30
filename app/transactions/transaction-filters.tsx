import Link from "next/link";

import type { TransactionFilterErrors, TransactionFilterValues } from "../../lib/transaction-filters";
import { categoryLabels, typeLabels } from "../../lib/transaction-options";

const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

function FilterError({ name, errors }: { name: keyof TransactionFilterValues; errors: TransactionFilterErrors }) {
  return errors[name]?.length ? (
    <p id={`filter-${name}-error`} className="mt-1 text-sm text-red-700">{errors[name]?.[0]}</p>
  ) : null;
}

export default function TransactionFiltersForm({
  values, errors,
}: { values: TransactionFilterValues; errors: TransactionFilterErrors }) {
  return (
    <section aria-labelledby="transaction-filters-heading" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id="transaction-filters-heading" className="text-xl font-semibold">Lọc giao dịch</h2>
      <p className="mt-1 text-sm text-slate-600">Để trống ngày để không giới hạn thời gian. Bộ lọc được lưu trên URL.</p>
      <form action="/transactions" method="get" noValidate className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-type" className="text-sm font-medium">Loại</label>
            <select id="filter-type" name="type" defaultValue={values.type} className={inputClass}
              aria-invalid={Boolean(errors.type?.length)} aria-describedby={errors.type?.length ? "filter-type-error" : undefined}>
              <option value="">Tất cả loại</option>
              {Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <FilterError name="type" errors={errors} />
          </div>
          <div>
            <label htmlFor="filter-category" className="text-sm font-medium">Danh mục</label>
            <select id="filter-category" name="category" defaultValue={values.category} className={inputClass}
              aria-invalid={Boolean(errors.category?.length)} aria-describedby={errors.category?.length ? "filter-category-error" : undefined}>
              <option value="">Tất cả danh mục</option>
              {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <FilterError name="category" errors={errors} />
          </div>
          {(["from", "to"] as const).map((name) => (
            <div key={name}>
              <label htmlFor={`filter-${name}`} className="text-sm font-medium">{name === "from" ? "Từ ngày" : "Đến ngày"}</label>
              <input id={`filter-${name}`} type="date" name={name} defaultValue={values[name]} className={inputClass}
                aria-invalid={Boolean(errors[name]?.length)} aria-describedby={errors[name]?.length ? `filter-${name}-error` : undefined} />
              <FilterError name={name} errors={errors} />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">Áp dụng bộ lọc</button>
          <Link href="/transactions" className="rounded text-blue-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4">Xóa bộ lọc</Link>
        </div>
      </form>
    </section>
  );
}
