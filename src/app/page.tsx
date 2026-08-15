import { format } from "date-fns";
import { PlaidLinkButton } from "@/components/PlaidLinkButton";
import { SyncButton } from "@/components/SyncButton";
import { StatTile } from "@/components/StatTile";
import { CategoryBarChart } from "@/components/CategoryBarChart";
import { TrendLineChart } from "@/components/TrendLineChart";
import { TransactionsTable } from "@/components/TransactionsTable";
import {
  getCategoryBreakdown,
  getMonthSummary,
  getMonthlyTrend,
  getRecentTransactions,
  hasLinkedAccounts,
} from "@/lib/spending";
import { logout } from "@/app/actions/auth";

export default async function Home() {
  const linked = await hasLinkedAccounts();
  const now = new Date();

  const [summary, categories, trend, transactions] = linked
    ? await Promise.all([
        getMonthSummary(now),
        getCategoryBreakdown(now),
        getMonthlyTrend(6),
        getRecentTransactions(15),
      ])
    : [null, [], [], []];

  return (
    <div className="min-h-screen bg-[#f9f9f7] font-sans dark:bg-[#0d0d0d]">
      <main className="mx-auto max-w-5xl px-6 py-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[color:var(--viz-primary-ink)]">Personal Finance Dashboard</h1>
            <p className="text-sm text-[color:var(--viz-secondary-ink)]">{format(now, "MMMM yyyy")}</p>
          </div>
          <div className="flex items-center gap-3">
            {linked && <SyncButton />}
            <PlaidLinkButton />
            <form action={logout}>
              <button
                type="submit"
                className="rounded-lg border border-black/10 px-4 py-2 text-sm font-medium text-[color:var(--viz-secondary-ink)] transition-colors hover:bg-black/5 dark:border-white/10 dark:hover:bg-white/5"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        {!linked ? (
          <div className="rounded-xl border border-black/10 bg-[color:var(--viz-surface)] p-10 text-center dark:border-white/10">
            <p className="text-[color:var(--viz-secondary-ink)]">
              Connect a bank account to see your spending, categorized and charted automatically.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <StatTile label="Spending this month" value={summary!.spending} />
              <StatTile label="Income this month" value={summary!.income} tone="good" />
              <StatTile label="Net" value={summary!.net} tone={summary!.net >= 0 ? "good" : "bad"} />
            </div>

            <section className="rounded-xl border border-black/10 bg-[color:var(--viz-surface)] p-6 dark:border-white/10">
              <h2 className="mb-4 text-base font-semibold text-[color:var(--viz-primary-ink)]">Spending by category</h2>
              <CategoryBarChart data={categories} />
            </section>

            <section className="rounded-xl border border-black/10 bg-[color:var(--viz-surface)] p-6 dark:border-white/10">
              <h2 className="mb-4 text-base font-semibold text-[color:var(--viz-primary-ink)]">Spending vs. income, last 6 months</h2>
              <TrendLineChart data={trend} />
            </section>

            <section className="rounded-xl border border-black/10 bg-[color:var(--viz-surface)] p-6 dark:border-white/10">
              <h2 className="mb-4 text-base font-semibold text-[color:var(--viz-primary-ink)]">Recent transactions</h2>
              <TransactionsTable transactions={transactions} />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
