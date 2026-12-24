"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

interface PRMonthlyRaw {
  month: string;
  author_login: string;
  count: number;
}

interface PRMonthlyChartProps {
  data: PRMonthlyRaw[];
}

const COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "hsl(var(--chart-6))",
  "hsl(var(--chart-7))",
  "hsl(var(--chart-8))",
  "hsl(var(--chart-9))",
  "hsl(var(--chart-10))",
];

function formatMonth(ym: string) {
  const [year, month] = ym.split("-");
  const date = new Date(Number(year), Number(month) - 1);
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

export function PRMonthlyChart({ data }: PRMonthlyChartProps) {
  const contributorTotals = new Map<string, number>();
  for (const row of data) {
    contributorTotals.set(row.author_login, (contributorTotals.get(row.author_login) || 0) + row.count);
  }
  const topContributors = Array.from(contributorTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([contributor]) => contributor);

  const monthMap = new Map<string, Record<string, number>>();
  for (const row of data) {
    if (!monthMap.has(row.month)) monthMap.set(row.month, {});
    const entry = monthMap.get(row.month)!;
    if (topContributors.includes(row.author_login)) {
      entry[row.author_login] = (entry[row.author_login] || 0) + row.count;
    } else {
      entry["Other"] = (entry["Other"] || 0) + row.count;
    }
  }

  const hasOther = Array.from(monthMap.values()).some((e) => e["Other"]);
  const chartData = Array.from(monthMap.entries())
    .map(([month, vals]) => ({ month, ...vals }))
    .sort((a, b) => a.month.localeCompare(b.month));

  const allKeys = hasOther ? [...topContributors, "Other"] : topContributors;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" tick={{ fontSize: 12 }} tickFormatter={formatMonth} />
        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
        <Tooltip labelFormatter={formatMonth} />
        <Legend />
        {allKeys.map((key, idx) => (
          <Bar
            key={key}
            dataKey={key}
            stackId="a"
            fill={key === "Other" ? "hsl(0, 0%, 60%)" : COLORS[idx % COLORS.length]}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
