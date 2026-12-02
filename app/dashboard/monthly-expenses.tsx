import { expenseColors } from "../../lib/expense-colors";
import type { MonthlyExpenses } from "../../lib/monthly-expenses";
import { categoryLabels } from "../../lib/transaction-options";
import ExpensePie from "./expense-pie";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const percentage = new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 1 });

export default function MonthlyExpenseSection({ data }: { data: MonthlyExpenses }) {
  return (
    <section aria-labelledby="monthly-expenses-title" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id="monthly-expenses-title" className="text-xl font-semibold">Chi tiêu theo danh mục · {data.label}</h2>
      <p className="mt-2 text-sm text-slate-600">Chỉ tính giao dịch chi tiêu theo ngày giao dịch trong tháng hiện tại, múi giờ Việt Nam (UTC+7).</p>
      <p className="mt-3 font-medium">Tổng chi trong tháng: <span className="tabular-nums">{money.format(data.total)}</span></p>
      {data.total === 0 ? <p className="mt-5 text-slate-600">Chưa có chi tiêu trong tháng này.</p> : (
        <div className="mt-5 grid min-w-0 items-center gap-6 md:grid-cols-2">
          <figure aria-labelledby="expense-chart-caption" className="min-w-0">
            <ExpensePie rows={data.rows} />
            <figcaption id="expense-chart-caption" className="mt-2 text-center text-sm text-slate-600">Tỷ trọng chi tiêu theo danh mục. Số liệu chi tiết có trong bảng.</figcaption>
          </figure>
          <div className="min-w-0 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <caption className="px-4 py-3 text-left font-medium">Bảng chi tiêu theo danh mục — {data.label}</caption>
              <thead className="border-y border-slate-200 bg-slate-100"><tr>
                <th scope="col" className="px-4 py-3">Danh mục</th>
                <th scope="col" className="px-4 py-3 text-right">Số tiền (VND)</th>
                <th scope="col" className="px-4 py-3 text-right">Tỷ trọng</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-200">{data.rows.map(row => (
                <tr key={row.category}>
                  <th scope="row" className="px-4 py-3 font-medium">
                    <span aria-hidden="true" className="mr-2 inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: expenseColors[row.category] }} />
                    {categoryLabels[row.category]}
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money.format(row.amount)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{percentage.format(row.share)}</td>
                </tr>
              ))}</tbody>
              <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold"><tr>
                <th scope="row" className="px-4 py-3">Tổng cộng</th>
                <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money.format(data.total)}</td>
                <td className="px-4 py-3 text-right">100%</td>
              </tr></tfoot>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
