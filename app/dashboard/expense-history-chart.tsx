"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "../../components/ui/chart";
import type { ExpenseHistoryRow } from "../../lib/expense-history";

const config: ChartConfig = { amount: { label: "Tổng chi", color: "#1d4ed8" } };
const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("vi-VN", { notation: "compact", maximumFractionDigits: 1 });

export default function ExpenseHistoryChart({ rows }: { rows: ExpenseHistoryRow[] }) {
  const data = rows.map(row => ({ label: row.label, amount: row.amount }));
  return (
    <ChartContainer config={config} className="h-72 w-full">
      <BarChart data={data} accessibilityLayer margin={{ top: 12, right: 12, bottom: 8, left: 0 }}>
        <CartesianGrid vertical={false} stroke="#e2e8f0" />
        <XAxis dataKey="label" tickFormatter={(label: string) => label.replace("Tháng ", "")}
          tickLine={false} axisLine={false} minTickGap={8} />
        <YAxis width={64} tickLine={false} axisLine={false} allowDecimals={false}
          tickFormatter={(value: number) => compact.format(value)} />
        <ChartTooltip formatter={(value: unknown) => [typeof value === "number" ? money.format(value) : String(value ?? ""), "Tổng chi"]}
          contentStyle={{ borderRadius: 8, backgroundColor: "#ffffff", color: "#0f172a" }} />
        <Bar dataKey="amount" name="Tổng chi" fill="var(--color-amount)" radius={[4, 4, 0, 0]}
          maxBarSize={56} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}
