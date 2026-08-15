import { NextResponse } from "next/server";
import { CountryCode, Products } from "plaid";
import { plaidClient } from "@/lib/plaid";
import { getSessionUserId } from "@/lib/dal";
import { logger, plaidErrorFields } from "@/lib/logger";

export async function POST() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: userId },
      client_name: "Personal Finance Dashboard",
      products: [Products.Transactions],
      country_codes: [CountryCode.Us],
      language: "en",
    });

    return NextResponse.json({ link_token: response.data.link_token });
  } catch (err) {
    logger.error("plaid.linkTokenCreate failed", plaidErrorFields(err));
    return NextResponse.json({ error: "Failed to create link token" }, { status: 500 });
  }
}
