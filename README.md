# Personal Finance Dashboard

Connects to your bank account via [Plaid](https://plaid.com), pulls in transactions,
and shows monthly spending broken down by category with charts.

Single-user app — no login system. Everything is scoped to whoever runs it locally.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- PostgreSQL via Prisma (with the `@prisma/adapter-pg` driver adapter, required in Prisma 7)
- Plaid API for bank linking and transaction sync
- Recharts for the dashboard charts

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Database.** If you don't already have Postgres running, this repo's dev
   database was created with Prisma's built-in local Postgres (no Docker needed):
   ```bash
   npx prisma dev -d --name personal-finance   # starts in the background, prints a connection string
   ```
   Put that connection string (or your own Postgres URL) in `.env` as `DATABASE_URL`.
   Then apply the schema:
   ```bash
   npx prisma migrate dev
   ```

3. **Plaid credentials.** Sign up at [dashboard.plaid.com](https://dashboard.plaid.com)
   and grab your **Sandbox** `client_id` and `secret` from Team Settings → Keys.
   Put them in `.env`:
   ```
   PLAID_CLIENT_ID="..."
   PLAID_SECRET="..."
   PLAID_ENV="sandbox"
   ```
   `.env.example` documents all required variables.

4. **Run it**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000), click **Connect a bank
   account**, and in Plaid's sandbox Link flow search for any institution and log
   in with username `user_good` / password `pass_good`. Then click **Sync
   transactions** to pull in sandbox transaction data.

## How data flows

1. `PlaidLinkButton` opens Plaid Link using a token from `POST /api/plaid/create-link-token`.
2. On success, the client sends the `public_token` to `POST /api/plaid/exchange-public-token`,
   which exchanges it for a permanent `access_token`, stores the linked `PlaidItem` +
   its `Account`s, and never sends the access token back to the browser.
3. `POST /api/plaid/sync-transactions` calls Plaid's `/transactions/sync` for every
   linked item (using the stored cursor, so re-syncs are incremental) and upserts
   transactions into Postgres, including Plaid's `personal_finance_category`.
4. The dashboard (`src/app/page.tsx`) reads directly from Postgres via
   `src/lib/spending.ts` — monthly totals, category breakdown, and a 6-month trend —
   and renders them with `CategoryBarChart` and `TrendLineChart`.

## Notes on going to production

- **This scaffold stores the Plaid `access_token` in plaintext** in the
  `plaid_items` table. That's acceptable for local sandbox use; before pointing this
  at a real bank account (`PLAID_ENV=production`), encrypt it at rest (e.g. with
  `pgcrypto` or an application-level KMS-backed cipher).
- Transaction sync is manual (`Sync transactions` button). For a real setup, add a
  Plaid webhook (`SYNC_UPDATES_AVAILABLE`) or a cron job hitting
  `/api/plaid/sync-transactions` instead.
- Errors are logged as structured JSON via `src/lib/logger.ts`, which redacts
  access tokens and secrets and pulls Plaid's `error_type`/`error_code`/`request_id`
  out of thrown errors — useful when filing a Plaid support ticket.
- No auth is implemented. If you deploy this somewhere reachable over the network,
  put it behind auth first — it holds a live bank data connection.
