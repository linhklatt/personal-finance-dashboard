import { formatCurrency } from "@/lib/format";

export function StatTile({
  label,
  value,
  tone = "neutral",
  featured = false,
  note,
}: {
  label: string;
  value: number;
  tone?: "neutral" | "good" | "bad";
  featured?: boolean;
  note?: string;
}) {
  return (
    <div className={`ledger-stat ${featured ? "ledger-stat-featured" : ""}`}>
      <p className="ledger-stat-label">{label}</p>
      <p className={`ledger-stat-value ledger-stat-${tone}`}>{formatCurrency(value)}</p>
      {note && <p className="ledger-stat-note">{note}</p>}
    </div>
  );
}
