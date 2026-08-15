"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { categorical } from "@/lib/chart-colors";
import { formatCurrency } from "@/lib/format";
import type { MonthlyTotal } from "@/lib/spending";

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ dataKey: string; value: number; color: string }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-black/10 bg-[color:var(--viz-surface)] px-3 py-2 text-sm shadow-sm dark:border-white/10">
      <p className="mb-1 text-[color:var(--viz-secondary-ink)]">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2 font-semibold text-[color:var(--viz-primary-ink)]">
          <span className="inline-block h-0.5 w-3" style={{ backgroundColor: entry.color }} />
          {formatCurrency(entry.value, true)}
          <span className="font-normal text-[color:var(--viz-secondary-ink)]">
            {entry.dataKey === "spending" ? "spending" : "income"}
          </span>
        </p>
      ))}
    </div>
  );
}

export function TrendLineChart({ data }: { data: MonthlyTotal[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--viz-gridline)" />
        <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "var(--viz-baseline)" }} tick={{ fill: "var(--viz-secondary-ink)", fontSize: 12 }} />
        <YAxis
          tickLine={false}
          axisLine={false}
          tick={{ fill: "var(--viz-secondary-ink)", fontSize: 12 }}
          tickFormatter={(v: number) => formatCurrency(v)}
          width={64}
        />
        <Tooltip content={<TrendTooltip />} cursor={{ stroke: "var(--viz-baseline)", strokeWidth: 1 }} />
        <Legend
          verticalAlign="top"
          align="left"
          height={32}
          formatter={(value: string) => (
            <span style={{ color: "var(--viz-secondary-ink)" }}>{value === "spending" ? "Spending" : "Income"}</span>
          )}
        />
        <Line type="monotone" dataKey="spending" stroke={categorical.blue.light} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 5 }} />
        <Line type="monotone" dataKey="income" stroke={categorical.orange.light} strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}
