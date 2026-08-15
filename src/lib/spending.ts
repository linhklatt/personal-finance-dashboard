import { endOfMonth, format, startOfMonth, subMonths } from "date-fns";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/dal";

// Plaid convention: positive amount = money out (expense), negative = money in (income/refund).

// Every query below scopes to the signed-in user by walking
// transaction -> account -> plaidItem.userId. Each function resolves the user
// itself so a caller cannot accidentally read another account's data.
function ownedByUser(userId: string) {
  return { account: { plaidItem: { userId } } };
}

export type CategoryTotal = {
  category: string;
  total: number;
};

export type MonthlyTotal = {
  month: string; // "2026-08"
  label: string; // "Aug 2026"
  spending: number;
  income: number;
};

function humanizeCategory(raw: string | null): string {
  if (!raw) return "Uncategorized";
  return raw
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");
}

export async function getCategoryBreakdown(monthDate: Date): Promise<CategoryTotal[]> {
  const userId = await requireUserId();
  const from = startOfMonth(monthDate);
  const to = endOfMonth(monthDate);

  const transactions = await prisma.transaction.findMany({
    where: { ...ownedByUser(userId), date: { gte: from, lte: to }, amount: { gt: 0 } },
    select: { amount: true, personalFinanceCategoryPrimary: true },
  });

  const totals = new Map<string, number>();
  for (const txn of transactions) {
    const category = humanizeCategory(txn.personalFinanceCategoryPrimary);
    totals.set(category, (totals.get(category) ?? 0) + txn.amount);
  }

  return Array.from(totals.entries())
    .map(([category, total]) => ({ category, total: Math.round(total * 100) / 100 }))
    .sort((a, b) => b.total - a.total);
}

export async function getMonthlyTrend(monthsBack = 6): Promise<MonthlyTotal[]> {
  const userId = await requireUserId();
  const from = startOfMonth(subMonths(new Date(), monthsBack - 1));
  const transactions = await prisma.transaction.findMany({
    where: { ...ownedByUser(userId), date: { gte: from } },
    select: { amount: true, date: true },
  });

  const byMonth = new Map<string, { spending: number; income: number }>();
  for (let i = 0; i < monthsBack; i++) {
    const key = format(subMonths(new Date(), monthsBack - 1 - i), "yyyy-MM");
    byMonth.set(key, { spending: 0, income: 0 });
  }

  for (const txn of transactions) {
    const key = format(txn.date, "yyyy-MM");
    const bucket = byMonth.get(key);
    if (!bucket) continue;
    if (txn.amount > 0) bucket.spending += txn.amount;
    else bucket.income += Math.abs(txn.amount);
  }

  return Array.from(byMonth.entries()).map(([month, totals]) => ({
    month,
    label: format(new Date(`${month}-01T00:00:00`), "MMM yyyy"),
    spending: Math.round(totals.spending * 100) / 100,
    income: Math.round(totals.income * 100) / 100,
  }));
}

export async function getMonthSummary(monthDate: Date) {
  const userId = await requireUserId();
  const from = startOfMonth(monthDate);
  const to = endOfMonth(monthDate);

  const transactions = await prisma.transaction.findMany({
    where: { ...ownedByUser(userId), date: { gte: from, lte: to } },
    select: { amount: true },
  });

  const spending = transactions
    .filter((t: { amount: number }) => t.amount > 0)
    .reduce((sum: number, t: { amount: number }) => sum + t.amount, 0);
  const income = transactions
    .filter((t: { amount: number }) => t.amount < 0)
    .reduce((sum: number, t: { amount: number }) => sum + Math.abs(t.amount), 0);

  return {
    spending: Math.round(spending * 100) / 100,
    income: Math.round(income * 100) / 100,
    net: Math.round((income - spending) * 100) / 100,
  };
}

export async function getRecentTransactions(limit = 15) {
  const userId = await requireUserId();
  return prisma.transaction.findMany({
    where: ownedByUser(userId),
    orderBy: { date: "desc" },
    take: limit,
    include: { account: true },
  });
}

export async function hasLinkedAccounts() {
  const userId = await requireUserId();
  const count = await prisma.plaidItem.count({ where: { userId } });
  return count > 0;
}
