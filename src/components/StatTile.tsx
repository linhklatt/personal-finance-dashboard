import { formatCurrency } from "@/lib/format";

export function StatTile({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "good" | "bad";
}) {
  const toneClass =
    tone === "good" ? "text-[#006300] dark:text-[#0ca30c]" : tone === "bad" ? "text-[#e34948]" : "text-[color:var(--viz-primary-ink)]";

  return (
    <div className="rounded-xl border border-black/10 bg-[color:var(--viz-surface)] p-5 dark:border-white/10">
      <p className="text-sm text-[color:var(--viz-secondary-ink)]">{label}</p>
      <p className={`mt-1 text-3xl font-semibold ${toneClass}`}>{formatCurrency(value)}</p>
    </div>
  );
}
