# Ledger · Personal Finance Dashboard

**Software engineering portfolio project by Linh Klatt** · Full-stack finance analytics

Ledger turns transaction data into a readable financial overview: monthly cash flow, category-level spending and recent activity. The application has a private, authenticated bank-connected workspace and a **separate, entirely fictional portfolio demo**.

![Ledger dashboard showing fictional June 2026 sample data](docs/dashboard-preview.png)

## Try the demo

**[Open the live Ledger demo](https://linhklatt.github.io/personal-finance-dashboard/)** · Fictional data only.

The standalone demo needs no credentials, database, packages, account or network API. Every amount and merchant is fictional. It does not connect to Plaid or collect bank information.

```bash
git clone https://github.com/linhklatt/personal-finance-dashboard.git
cd personal-finance-dashboard
python3 -m http.server 8080 --directory demo
```

Open **http://localhost:8080**.

- Explore six sample reporting periods; income, spending and net cash flow reconcile with the displayed transactions.
- Compare cash flow with a grouped bar chart and inspect the chart's underlying data table.
- See a category breakdown with totals and adjustable monthly budget limits.
- Search merchants, filter by category and income/expense type, and reset the filters.
- Responsive desktop and mobile layouts with keyboard controls.
- Budget edits last only for the current browser session. No data is stored or sent anywhere by the demo.

## Full-stack application

The separate Next.js application connects to Plaid in a private workspace and retrieves, stores, and categorizes transactions. It includes sign-up and sign-in, bank linking, transaction synchronization, monthly cash-flow summaries and a six-month trend. The demo adds illustrative budget editing and richer sample filters; those features are not yet persisted by the bank-connected app.

| Layer | Technology |
| --- | --- |
| Front end | Next.js App Router, React, TypeScript, Tailwind CSS |
| Data visualization | Recharts in the full-stack app; SVG and CSS in the isolated demo |
| Database | PostgreSQL, Prisma |
| Integration | Plaid Link and Transactions Sync API |
| Authentication | Signed HTTP-only session cookies, scrypt password hashes |
| Token storage | AES-256-GCM encryption with per-item authenticated context |
| Tests | Node.js test runner; GitHub Actions |

### Architecture

```text
Private workspace (Next.js)
  Browser -> authenticated pages / API handlers
          -> Plaid token exchange and incremental transaction sync
          -> Prisma / PostgreSQL
          -> user-scoped spending queries and charts

Public sample workspace (demo/)
  Local fictional transaction fixture -> pure analytics functions
                                      -> DOM / SVG / CSS
  No connection to private routes, database, or Plaid
```

```text
src/app/          Authenticated dashboard, login/signup and Plaid routes
src/components/  Reusable chart, transaction and authentication components
src/lib/         Data access, calculations, session and encryption helpers
prisma/          Data model and migrations
demo/            Standalone sample dashboard, styles, fixtures and analytics
tests/           Sample analytics and security-helper unit tests
docs/            Screenshot of the sample dashboard
```

## Run the private application locally (sandbox)

1. Install Node.js 24 and PostgreSQL (or use Prisma's local development database).

   ```bash
   npm ci
   cp .env.example .env
   ```

2. Set the values in your new local `.env`. Never commit credentials:

   - `DATABASE_URL`: your own local PostgreSQL database.
   - `PLAID_CLIENT_ID` and `PLAID_SECRET`: Plaid **Sandbox** credentials.
   - `PLAID_ENV=sandbox`.
   - `SESSION_SECRET`: a separate random session-signing secret.
   - `ENCRYPTION_KEY`: a separate, random 32-byte base64-encoded encryption key.

   Generate local secrets with `openssl rand -base64 32` (run separately for each secret).

3. Generate the client, apply migrations against the new local sandbox database, and start:

   ```bash
   npx prisma generate
   npx prisma migrate dev
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000), create a local account, and use the Plaid Sandbox test institution and test credentials. The **Sync transactions** button requests the latest sandbox transactions.

## Validation

```bash
npm test
npm run lint
npx prisma generate
npx next typegen
npx tsc --noEmit
```

The tests check date/fixture integrity, currency arithmetic using integer cents, monthly totals, filter composition, budget overruns, encryption authentication and password verification. They use synthetic inputs only and do not call Plaid or a database. The public demo is exercised at desktop and mobile viewport widths.

## Privacy and deployment

Only the contents of `demo/` are intended for public static hosting. The demo uses a restrictive content security policy that prevents outbound data requests. Never publish a real transaction database, access tokens, or environment files.

The existing private app encrypts newly exchanged Plaid tokens and uses authenticated, user-scoped data queries. Legacy plaintext tokens require the repository's local backfill script, after a backup. A production bank-connected deployment needs a separate review of authentication, enrollment and account ownership, authorization, token rotation, hosting, logging, and operational controls. The original migration behavior that gives the first signup ownership of pre-authentication items must not be exposed on a public sign-up server with historical data. This portfolio refresh is not a production-security certification.

The demo presents fictional information for demonstrating engineering skills, not financial advice.

## Project evolution

The original full-stack finance app and its integrations remain intact. This AI-assisted portfolio refresh introduces the Ledger visual system, improves the private dashboard's presentation, and adds an isolated public-ready demo, documentation and tests so employers can explore the project without connecting a bank.
