import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("./expense-pie", () => ({ default: () => createElement("div", { "data-testid": "expense-pie" }) }));
import MonthlyExpenseSection from "./monthly-expenses";

describe("monthly expense accessible table", () => {
  it("provides caption, row/column headers, VND amounts, percentages and total beside the chart", () => {
    const html = renderToStaticMarkup(createElement(MonthlyExpenseSection, { data: {
      label: "Tháng 12/2026", total: 100000,
      rows: [{ category: "FOOD", amount: 60000, share: 0.6 }, { category: "TRANSPORT", amount: 40000, share: 0.4 }],
    } }));
    expect(html).toContain("<caption"); expect(html).toContain('scope="col"'); expect(html).toContain('scope="row"');
    expect(html).toContain("Ăn uống"); expect(html).toContain("Di chuyển");
    expect(html).toContain("60.000"); expect(html).toContain("40.000"); expect(html).toContain("100.000");
    expect(html).toContain("60%"); expect(html).toContain("40%");
    expect(html).toContain("Tổng cộng"); expect(html).toContain('data-testid="expense-pie"');
    expect(html).toContain("Tháng 12/2026");
  });
  it("shows an empty state without a chart or invalid percentages", () => {
    const html = renderToStaticMarkup(createElement(MonthlyExpenseSection, { data: { label: "Tháng 12/2026", total: 0, rows: [] } }));
    expect(html).toContain("Chưa có chi tiêu trong tháng này.");
    expect(html).not.toContain('data-testid="expense-pie"'); expect(html).not.toContain("NaN");
  });
  it("shows 100 percent for a single category", () => {
    const html = renderToStaticMarkup(createElement(MonthlyExpenseSection, { data: {
      label: "Tháng 12/2026", total: 5000, rows: [{ category: "TRANSPORT", amount: 5000, share: 1 }],
    } }));
    expect(html).toContain("100%"); expect(html).toContain("5.000");
  });
});
