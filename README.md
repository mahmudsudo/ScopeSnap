# ScopeSnap

Turn client briefs into structured freelance proposals with deliverables, exclusions, milestones, suggested pricing, terms and next steps.

## Stack
React + TypeScript + Vite, Express, PostgreSQL, bcrypt password hashing, signed HTTP-only sessions, OpenAI-compatible generation and Paystack hosted checkout.

## Setup
```bash
npm install
cp .env.example .env
# Configure DATABASE_URL, SESSION_SECRET, OPENAI_API_KEY and Paystack test settings.
npm run dev
``
PostgreSQL is required for accounts and quotas. Tables are automatically created on server startup; see `server/schema.sql`.

## Render setup
1. Create a PostgreSQL database in Render.
2. Set the web service's `DATABASE_URL` to the database's **internal connection string**.
3. Set `SESSION_SECRET` to a random value of at least 32 characters (generate with `openssl rand -base64 48`).
4. Set `APP_URL` to the deployed HTTPS URL.
5. Configure `OPENAI_API_KEY` and the Paystack variables below.
6. Redeploy and check `/api/health`. `databaseConfigured` and `accountsConfigured` should be true.

## Accounts and limits
Email/password registration (password minimum 10 characters), bcrypt password hashes and signed seven-day HTTP-only, SameSite=Lax session cookies. Authentication is required for proposal generation and checkout. Server-enforced monthly proposal limits: Starter 5, Pro 100, Agency 500. Successful generations increment usage in PostgreSQL.

## Paystack
1. Use your Paystack TEST secret in `PAYSTACK_SECRET_KEY`.
2. Create NGN ₦15,000/month Pro and ₦30,000/month Agency plans; configure `PAYSTACK_PLAN_PRO_CODE` and `PAYSTACK_PLAN_AGENCY_CODE`.
3. Set `PAYSTACK_CURRENCY=NGN`, `APP_URL` and webhook URL `https://YOUR-DOMAIN/api/paystack/webhook`.
4. Register/sign in before checkout. The authenticated account email and user ID are associated with the checkout.
5. On return, the server verifies payment status, currency, product, user ID and email before activating the plan.
6. Webhooks verify HMAC-SHA512 against the raw body, store event keys for idempotency, and process successful charges, subscription creation, failed invoices, disablement and non-renewal.

## Environment
`DATABASE_URL`, `SESSION_SECRET`, `OPENAI_API_KEY`, `OPENAI_MODEL`, optional `OPENAI_BASE_URL`, `DEMO_MODE`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_CURRENCY`, `PAYSTACK_PLAN_PRO_CODE`, `PAYSTACK_PLAN_AGENCY_CODE`, `APP_URL`.

## Launch limitations
Email verification, password reset, MFA, account recovery and completed privacy/terms pages are not yet implemented. Complete these, plus retention/deletion workflows, backups and monitoring, before broad production use. AI proposal pricing and terms are drafts that must be reviewed. Client briefs are sent to the configured AI provider.
