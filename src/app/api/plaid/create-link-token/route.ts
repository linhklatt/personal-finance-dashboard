import { NextResponse } from "next/server";
import { CountryCode, Products } from "plaid";
import { plaidClient } from "@/lib/plaid";
import { logger, plaidErrorFields } from "@/lib/logger";

export async function POST() {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: "personal-finance-single-user" },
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
