import { NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/dal";
import { decryptSecret } from "@/lib/encryption";
import { logger, plaidErrorFields } from "@/lib/logger";
import type { Account } from "@/generated/prisma/client";

export async function POST() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const items = await prisma.plaidItem.findMany({
    where: { userId },
    include: { accounts: true },
  });
  let added = 0;
  let modified = 0;
  let removed = 0;

  for (const item of items) {
    const accountRowByPlaidId = new Map(item.accounts.map((a: Account) => [a.accountId, a.id]));
    let cursor = item.transactionsCursor ?? undefined;
    let hasMore = true;

    try {
      // Decrypted per item and kept only for the duration of this sync.
      const accessToken = decryptSecret(item.accessToken, item.itemId);

      while (hasMore) {
        const response = await plaidClient.transactionsSync({
          access_token: accessToken,
          cursor,
        });
        const data = response.data;

        for (const account of data.accounts ?? []) {
          if (!accountRowByPlaidId.has(account.account_id)) {
            const created = await prisma.account.create({
              data: {
                accountId: account.account_id,
                plaidItemId: item.id,
                name: account.name,
                officialName: account.official_name ?? undefined,
                mask: account.mask ?? undefined,
                type: account.type,
                subtype: account.subtype ?? undefined,
                currentBalance: account.balances.current ?? undefined,
                availableBalance: account.balances.available ?? undefined,
                isoCurrencyCode: account.balances.iso_currency_code ?? undefined,
              },
            });
            accountRowByPlaidId.set(account.account_id, created.id);
          }
        }

        for (const txn of data.added.concat(data.modified)) {
          const accountRowId = accountRowByPlaidId.get(txn.account_id);
          if (!accountRowId) continue;

          await prisma.transaction.upsert({
            where: { transactionId: txn.transaction_id },
            create: {
              transactionId: txn.transaction_id,
              accountId: accountRowId,
              amount: txn.amount,
              isoCurrencyCode: txn.iso_currency_code ?? undefined,
              date: new Date(txn.date),
              authorizedDate: txn.authorized_date ? new Date(txn.authorized_date) : undefined,
              name: txn.name,
              merchantName: txn.merchant_name ?? undefined,
              pending: txn.pending,
              personalFinanceCategoryPrimary: txn.personal_finance_category?.primary,
              personalFinanceCategoryDetailed: txn.personal_finance_category?.detailed,
              categoryIconUrl: txn.personal_finance_category_icon_url ?? undefined,
            },
            update: {
              amount: txn.amount,
              date: new Date(txn.date),
              authorizedDate: txn.authorized_date ? new Date(txn.authorized_date) : undefined,
              name: txn.name,
              merchantName: txn.merchant_name ?? undefined,
              pending: txn.pending,
              personalFinanceCategoryPrimary: txn.personal_finance_category?.primary,
              personalFinanceCategoryDetailed: txn.personal_finance_category?.detailed,
              categoryIconUrl: txn.personal_finance_category_icon_url ?? undefined,
            },
          });
        }
        added += data.added.length;
        modified += data.modified.length;

        for (const txn of data.removed) {
          if (!txn.transaction_id) continue;
          await prisma.transaction.deleteMany({ where: { transactionId: txn.transaction_id } });
          removed += 1;
        }

        cursor = data.next_cursor;
        hasMore = data.has_more;
      }

      await prisma.plaidItem.update({
        where: { id: item.id },
        data: { transactionsCursor: cursor },
      });
    } catch (err) {
      logger.error("plaid.transactionsSync failed", { item_id: item.itemId, ...plaidErrorFields(err) });
      return NextResponse.json({ error: "Failed to sync transactions" }, { status: 500 });
    }
  }

  return NextResponse.json({ added, modified, removed });
}
