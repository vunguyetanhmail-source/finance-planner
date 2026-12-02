import type { ExpenseHistory, ExpenseHistoryRow } from "../../lib/expense-history";
import ExpenseHistoryChart from "./expense-history-chart";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const percentage = new Intl.NumberFormat("vi-VN", { style: "percent", maximumFractionDigits: 1 });

function describeChange(row: ExpenseHistoryRow) {
  if (row.change === null) return "— (tháng đầu trong báo cáo)";
  if (row.change === 0) return "Không đổi (0%)";
  const direction = row.change > 0 ? "Tăng" : "Giảm";
  const difference = money.format(Math.abs(row.change));
  if (row.changeRate === null) return `${direction} ${difference} (tháng trước không có chi tiêu)`;
  return `${direction} ${difference} (${percentage.format(Math.abs(row.changeRate))})`;
}

export default function ExpenseHistorySection({ data }: { data: ExpenseHistory }) {
  const current = data.rows[data.rows.length - 1];
  return (
    <section aria-labelledby="expense-history-title" className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 id="expense-history-title" className="text-xl font-semibold">So sánh chi tiêu 6 tháng gần nhất</h2>
      <p className="mt-2 text-sm text-slate-600">Theo ngày giao dịch, múi giờ Việt Nam (UTC+7). Chỉ tính chi tiêu; tháng không có chi tiêu được ghi là 0.</p>
      <p className="mt-2 text-sm text-slate-600">Tháng hiện tại chưa kết thúc. So sánh với toàn bộ tháng trước chỉ mang tính tham khảo, không phải dự báo.</p>
      <p className="mt-3 font-medium">Tổng chi trong 6 tháng: <span className="tabular-nums">{money.format(data.total)}</span></p>
      {data.total === 0 ? <p className="mt-4 text-slate-600">Chưa có chi tiêu trong 6 tháng này.</p> : (
        <>
          <p className="mt-3 text-sm">{current.label} so với tháng trước: {describeChange(current)}.</p>
          <figure aria-labelledby="expense-history-caption" className="mt-5 min-w-0">
            <ExpenseHistoryChart rows={data.rows} />
            <figcaption id="expense-history-caption" className="mt-2 text-center text-sm text-slate-600">Tổng chi từng tháng (VND). Số liệu và mức thay đổi có trong bảng bên dưới.</figcaption>
          </figure>
        </>
      )}
      <div className="mt-5 min-w-0 overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full text-left text-sm">
          <caption className="px-4 py-3 text-left font-medium">Bảng so sánh chi tiêu 6 tháng — {data.rows[0].label} đến {current.label}</caption>
          <thead className="border-y border-slate-200 bg-slate-100"><tr>
            <th scope="col" className="px-4 py-3">Tháng</th>
            <th scope="col" className="px-4 py-3 text-right">Tổng chi (VND)</th>
            <th scope="col" className="px-4 py-3">So với tháng trước</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-200">{data.rows.map(row => (
            <tr key={row.key}>
              <th scope="row" className="px-4 py-3 font-medium">{row.label}{row.isCurrent ? " (hiện tại)" : ""}</th>
              <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money.format(row.amount)}</td>
              <td className="min-w-48 px-4 py-3 tabular-nums">{describeChange(row)}</td>
            </tr>
          ))}</tbody>
          <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold"><tr>
            <th scope="row" className="px-4 py-3">Tổng cộng</th>
            <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{money.format(data.total)}</td>
            <td className="px-4 py-3">—</td>
          </tr></tfoot>
        </table>
      </div>
    </section>
  );
}
