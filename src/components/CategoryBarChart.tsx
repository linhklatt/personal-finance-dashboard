"use client";

import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { sequentialBlue } from "@/lib/chart-colors";
import { formatCurrency } from "@/lib/format";
import type { CategoryTotal } from "@/lib/spending";

function CategoryTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: CategoryTotal }> }) {
  if (!active || !payload?.length) return null;
  const { category, total } = payload[0].payload;
  return (
    <div className="rounded-lg border border-black/10 bg-[color:var(--viz-surface)] px-3 py-2 text-sm shadow-sm dark:border-white/10">
      <p className="font-semibold text-[color:var(--viz-primary-ink)]">{formatCurrency(total, true)}</p>
      <p className="text-[color:var(--viz-secondary-ink)]">{category}</p>
    </div>
  );
}

export function CategoryBarChart({ data }: { data: CategoryTotal[] }) {
  if (data.length === 0) {
    return <p className="py-8 text-center text-sm text-[color:var(--viz-muted-ink)]">No spending recorded this month yet.</p>;
  }

  // Cap at 8 categorical-magnitude rows; fold the rest into "Other" so the
  // ramp stays legible per the series-count ladder.
  const top = data.slice(0, 7);
  const rest = data.slice(7);
  const chartData = rest.length
    ? [...top, { category: "Other", total: Math.round(rest.reduce((sum, d) => sum + d.total, 0) * 100) / 100 }]
    : top;

  const max = Math.max(...chartData.map((d) => d.total));

  return (
    <ResponsiveContainer width="100%" height={Math.max(chartData.length * 40, 160)}>
      <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 48, left: 8, bottom: 4 }} barCategoryGap="30%">
        <XAxis type="number" hide domain={[0, max * 1.15]} />
        <YAxis
          type="category"
          dataKey="category"
          width={120}
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--viz-secondary-ink)", fontSize: 13 }}
        />
        <Tooltip cursor={{ fill: "var(--viz-gridline)", opacity: 0.4 }} content={<CategoryTooltip />} />
        <Bar
          dataKey="total"
          radius={[0, 4, 4, 0]}
          maxBarSize={24}
          label={{
            position: "right",
            formatter: (v: unknown) => (v == null ? "" : formatCurrency(Number(v))),
            fill: "var(--viz-secondary-ink)",
            fontSize: 12,
          }}
        >
          {chartData.map((entry, index) => (
            <Cell
              key={entry.category}
              fill={sequentialBlue[Math.min(index + 3, sequentialBlue.length - 1)]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
