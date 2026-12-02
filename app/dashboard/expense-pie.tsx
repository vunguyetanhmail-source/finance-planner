"use client";

import { Pie, PieChart } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "../../components/ui/chart";
import { expenseColors } from "../../lib/expense-colors";
import type { MonthlyExpenseRow } from "../../lib/monthly-expenses";
import { categoryLabels } from "../../lib/transaction-options";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const chartConfig: ChartConfig = Object.fromEntries(Object.entries(categoryLabels).map(([category, label]) => [
  category, { label, color: expenseColors[category as keyof typeof expenseColors] },
]));

export default function ExpensePie({ rows }: { rows: MonthlyExpenseRow[] }) {
  const data = rows.map(row => ({ amount: row.amount, label: categoryLabels[row.category], fill: `var(--color-${row.category})` }));
  return (
    <ChartContainer config={chartConfig} className="mx-auto h-72 w-full max-w-sm">
      <PieChart accessibilityLayer>
        <Pie data={data} dataKey="amount" nameKey="label" cx="50%" cy="50%" outerRadius="85%"
          stroke="#ffffff" strokeWidth={2} isAnimationActive={false} />
        <ChartTooltip formatter={(value: unknown) => typeof value === "number" ? money.format(value) : String(value ?? "")}
          contentStyle={{ borderRadius: 8, backgroundColor: "#ffffff", color: "#0f172a" }} />
      </PieChart>
    </ChartContainer>
  );
}
