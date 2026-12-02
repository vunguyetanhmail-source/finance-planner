import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("./expense-history-chart", () => ({ default: () => createElement("div", { "data-testid": "history-chart" }) }));
import ExpenseHistorySection from "./expense-history";
import { summarizeExpenseHistory } from "../../lib/expense-history";

const now = new Date("2026-12-02T12:00:00Z");
const group = (date: string, amount: number) => ({ date: new Date(date), amount });

describe("expense history table and context", () => {
  it("shows all six months, accessible headers, VND and the incomplete-month warning", () => {
    const data = summarizeExpenseHistory([group("2026-11-15", 4000), group("2026-12-01", 135000)], now);
    const html = renderToStaticMarkup(createElement(ExpenseHistorySection, { data }));
    expect(html).toContain("<caption");
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).toContain('data-testid="history-chart"');
    for (const month of [7, 8, 9, 10, 11, 12]) expect(html).toContain(`Tháng ${month}/2026`);
    expect(html).toContain("135.000");
    expect(html).toContain("139.000");
    expect(html).toContain("3.275%");
    expect(html).toContain("Tháng hiện tại chưa kết thúc");
    expect(html).toContain("(hiện tại)");
  });
  it("keeps the six zero rows with an empty state and no chart", () => {
    const html = renderToStaticMarkup(createElement(ExpenseHistorySection, { data: summarizeExpenseHistory([], now) }));
    expect(html).toContain("Chưa có chi tiêu trong 6 tháng này.");
    expect(html).toContain("<table");
    expect(html).toContain("Không đổi (0%)");
    expect(html).not.toContain('data-testid="history-chart"');
    expect(html).not.toMatch(/NaN|Infinity/);
  });
  it("explains a zero baseline without an invented percentage", () => {
    const html = renderToStaticMarkup(createElement(ExpenseHistorySection, {
      data: summarizeExpenseHistory([group("2026-12-02", 5000)], now),
    }));
    expect(html).toContain("tháng trước không có chi tiêu");
    expect(html).toContain("Tăng 5.000");
    expect(html).toContain("tháng đầu trong báo cáo");
    expect(html).not.toMatch(/NaN|Infinity/);
  });
  it("uses explicit text for a decrease without relying on color", () => {
    const html = renderToStaticMarkup(createElement(ExpenseHistorySection, {
      data: summarizeExpenseHistory([group("2026-11-15", 10000), group("2026-12-02", 5000)], now),
    }));
    expect(html).toContain("Giảm 5.000");
    expect(html).toContain("(50%)");
  });
});
