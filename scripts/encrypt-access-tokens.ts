/**
 * One-time backfill: encrypts any plaid_items.access_token still stored as
 * plaintext. Safe to re-run — rows already in the v1 envelope are skipped.
 *
 *   node scripts/encrypt-access-tokens.ts
 *
 * Run this once per environment after deploying the encryption change, and
 * before restarting the app, since the read path rejects plaintext tokens.
 */
import "dotenv/config";
import { Client } from "pg";
import { encryptSecret, isEncrypted } from "../src/lib/encryption.ts";

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const { rows } = await client.query<{
  id: string;
  item_id: string;
  access_token: string;
}>("select id, item_id, access_token from plaid_items");

let encrypted = 0;
let alreadyDone = 0;

for (const row of rows) {
  if (isEncrypted(row.access_token)) {
    alreadyDone += 1;
    continue;
  }

  // The item_id is the AAD, matching what the application uses on read.
  await client.query("update plaid_items set access_token = $1 where id = $2", [
    encryptSecret(row.access_token, row.item_id),
    row.id,
  ]);
  encrypted += 1;
}

console.log(
  `plaid_items: ${rows.length} total, ${encrypted} newly encrypted, ${alreadyDone} already encrypted`,
);

await client.end();
