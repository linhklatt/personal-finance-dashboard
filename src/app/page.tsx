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
    <div className="ledger-shell min-h-screen">
      <main className="ledger-main">
        <header className="ledger-header">
          <div className="ledger-brand" aria-label="Ledger personal finance">
            <span className="ledger-mark" aria-hidden="true"><i /><i /><i /></span>
            <div><strong>ledger.</strong><small>PERSONAL FINANCE</small></div>
          </div>
          <div className="ledger-actions">
            {linked && <SyncButton />}
            <PlaidLinkButton />
            <form action={logout}>
              <button type="submit" className="ledger-button">Sign out</button>
            </form>
          </div>
        </header>

        <section className="ledger-intro">
          <div>
            <p className="ledger-eyebrow">YOUR MONEY, IN FOCUS</p>
            <h1>Financial overview</h1>
            <p className="ledger-subtitle">A clearer picture of where your money goes.</p>
          </div>
          <span className="ledger-period">{format(now, "MMMM yyyy")}</span>
        </section>

        {!linked ? (
          <section className="ledger-empty">
            <span className="ledger-empty-mark" aria-hidden="true">＋</span>
            <h2>Start with your first account</h2>
            <p>Connect a bank account using the button above to see categorized spending, cash flow and recent transactions.</p>
          </section>
        ) : (
          <div className="ledger-stack">
            <div className="ledger-stats">
              <StatTile label="Net cash flow" value={summary!.net} tone={summary!.net >= 0 ? "good" : "bad"} featured note="Inflows minus outflows" />
              <StatTile label="Total inflows" value={summary!.income} tone="good" note="Money received, including refunds" />
              <StatTile label="Total outflows" value={summary!.spending} note="Money spent this month" />
            </div>

            <div className="ledger-charts">
              <section className="ledger-panel">
                <p className="ledger-eyebrow">CASH FLOW</p>
                <h2>Six-month trend</h2>
                <p className="ledger-subtitle">Inflows and outflows over time</p>
                <TrendLineChart data={trend} />
              </section>

              <section className="ledger-panel">
                <p className="ledger-eyebrow">SPENDING MIX</p>
                <h2>Spending by category</h2>
                <p className="ledger-subtitle">Your top spending categories this month</p>
                <CategoryBarChart data={categories} />
              </section>
            </div>

            <section className="ledger-panel">
              <p className="ledger-eyebrow">ACTIVITY</p>
              <h2>Recent transactions</h2>
              <p className="ledger-subtitle">Up to 15 of your most recent transactions</p>
              <TransactionsTable transactions={transactions} />
            </section>
          </div>
        )}
        <footer className="ledger-footer">Ledger · Personal Finance Dashboard</footer>
      </main>
    </div>
  );
}
