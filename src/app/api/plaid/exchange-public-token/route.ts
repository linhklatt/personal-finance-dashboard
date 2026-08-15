import { NextResponse } from "next/server";
import { plaidClient } from "@/lib/plaid";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/dal";
import { encryptSecret } from "@/lib/encryption";
import { logger, plaidErrorFields } from "@/lib/logger";

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  const { public_token } = await request.json();

  if (!public_token) {
    return NextResponse.json({ error: "public_token is required" }, { status: 400 });
  }

  try {
    const exchange = await plaidClient.itemPublicTokenExchange({ public_token });
    const { access_token, item_id } = exchange.data;

    let institutionId: string | undefined;
    let institutionName: string | undefined;
    try {
      const itemResponse = await plaidClient.itemGet({ access_token });
      institutionId = itemResponse.data.item.institution_id ?? undefined;
      if (institutionId) {
        const institution = await plaidClient.institutionsGetById({
          institution_id: institutionId,
          country_codes: ["US" as never],
        });
        institutionName = institution.data.institution.name;
      }
    } catch (err) {
      logger.warn("plaid.institution lookup failed, continuing without it", plaidErrorFields(err));
    }

    const item = await prisma.plaidItem.create({
      data: {
        itemId: item_id,
        userId,
        // Encrypted at rest; item_id is the AAD, so the ciphertext is bound to this row.
        accessToken: encryptSecret(access_token, item_id),
        institutionId,
        institutionName,
      },
    });

    const accountsResponse = await plaidClient.accountsGet({ access_token });
    await prisma.account.createMany({
      data: accountsResponse.data.accounts.map((account) => ({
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
      })),
    });

    return NextResponse.json({ item_id: item.itemId, accounts: accountsResponse.data.accounts.length });
  } catch (err) {
    logger.error("plaid.exchangePublicToken failed", plaidErrorFields(err));
    return NextResponse.json({ error: "Failed to link account" }, { status: 500 });
  }
}
