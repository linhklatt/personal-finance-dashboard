import { format } from "date-fns";
import { formatCurrency } from "@/lib/format";
import type { Account, Transaction } from "@/generated/prisma/client";

type Row = Transaction & { account: Account };

export function TransactionsTable({ transactions }: { transactions: Row[] }) {
  if (transactions.length === 0) {
    return <p className="py-8 text-center text-sm text-[color:var(--viz-muted-ink)]">No transactions yet. Connect a bank account and sync to see activity here.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-black/10 text-left text-[color:var(--viz-muted-ink)] dark:border-white/10">
            <th className="py-2 font-medium">Date</th>
            <th className="py-2 font-medium">Merchant</th>
            <th className="py-2 font-medium">Account</th>
            <th className="py-2 font-medium">Category</th>
            <th className="py-2 text-right font-medium tabular-nums">Amount</th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((txn) => (
            <tr key={txn.id} className="border-b border-black/5 last:border-0 dark:border-white/5">
              <td className="py-2 text-[color:var(--viz-secondary-ink)]">{format(txn.date, "MMM d")}</td>
              <td className="py-2 text-[color:var(--viz-primary-ink)]">
                {txn.merchantName ?? txn.name}
                {txn.pending && <span className="ml-2 text-xs text-[color:var(--viz-muted-ink)]">Pending</span>}
              </td>
              <td className="py-2 text-[color:var(--viz-secondary-ink)]">
                {txn.account.name}
                {txn.account.mask ? ` ••${txn.account.mask}` : ""}
              </td>
              <td className="py-2 text-[color:var(--viz-secondary-ink)]">
                {txn.personalFinanceCategoryPrimary
                  ? txn.personalFinanceCategoryPrimary
                      .split("_")
                      .map((w: string) => w.charAt(0) + w.slice(1).toLowerCase())
                      .join(" ")
                  : "Uncategorized"}
              </td>
              <td
                className={`py-2 text-right tabular-nums font-medium ${
                  txn.amount > 0 ? "text-[color:var(--viz-primary-ink)]" : "text-[#006300] dark:text-[#0ca30c]"
                }`}
              >
                {txn.amount > 0 ? "-" : "+"}
                {formatCurrency(Math.abs(txn.amount), true)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
