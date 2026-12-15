# ScopeSnap

Turn client briefs into structured freelance proposals with deliverables, exclusions, milestones, suggested pricing, terms and next steps.

## Stack
React + TypeScript + Vite frontend; Express API; OpenAI-compatible chat completions; browser print-to-PDF; Render single-service deployment; Paystack hosted checkout.

## Local setup
```bash
npm install
cp .env.example .env
# Add OPENAI_API_KEY and Paystack test configuration to .env
npm run dev
```
Vite proxies `/api` requests to Express on port 8787. Without an AI key, set `DEMO_MODE=true` for a clearly labelled sample generator.

## Render
Connect this repository as a Web Service. The included render.yaml configures the build, `npm start`, and `/api/health`. Add `OPENAI_API_KEY` and the Paystack environment variables in Render. Keep Paystack secret keys server-side; never use a `VITE_` prefix for secrets.

## Paystack test setup
1. Add your Paystack **TEST** secret key to `.env` as `PAYSTACK_SECRET_KEY` (never commit `.env`).
2. Run `npm run paystack:create-plans` to create the NGN ₦15,000/month Pro and ₦30,000/month Agency plans in the test integration. Amounts are sent to Paystack in kobo. Copy the two plan codes printed by the script.
3. Configure their plan codes as `PAYSTACK_PLAN_PRO_CODE` and `PAYSTACK_PLAN_AGENCY_CODE` in Render.
4. Add the test secret key as `PAYSTACK_SECRET_KEY`, set `PAYSTACK_CURRENCY=NGN`, and set `APP_URL` to the public HTTPS ScopeSnap URL.
5. Set the test webhook URL in Paystack to `https://YOUR-SCOPESNAP-DOMAIN/api/paystack/webhook`.
6. Test checkout and verify the returned transaction reference using `GET /api/paystack/verify?reference=...`.

The checkout endpoint accepts `{ "plan": "pro" | "agency", "email": "customer@example.com" }` at `POST /api/checkout` and returns a hosted Paystack authorization URL. The server verifies transaction status, currency and ScopeSnap metadata. The webhook validates Paystack's `x-paystack-signature` using the configured secret key.

## Environment
- `OPENAI_API_KEY`: server-side AI provider key
- `OPENAI_MODEL`: defaults to gpt-4o-mini
- `OPENAI_BASE_URL`: optional compatible provider endpoint
- `DEMO_MODE`: clearly labelled sample fallback
- `PAYSTACK_SECRET_KEY`: Paystack test secret key during testing; live secret after approval
- `PAYSTACK_CURRENCY`: subscription plan currency; set to `NGN`
- `PAYSTACK_PLAN_PRO_CODE`, `PAYSTACK_PLAN_AGENCY_CODE`: monthly Paystack plan codes
- `APP_URL`: public HTTPS application URL used for payment callback

## MVP boundaries
There is no authentication, customer account system, persistent subscription database, server-enforced free quota, or automated paid-feature entitlement yet. Payment verification currently confirms the transaction but does not unlock account features. The webhook validates and acknowledges signed events but does not persist subscription lifecycle changes. Add authentication, durable billing records, entitlement enforcement, idempotent webhook processing, retention controls and legal review before accepting production subscriptions. AI-generated scope, prices and terms are drafts; review before sending. Briefs are transmitted to your configured AI provider. Privacy and terms pages are placeholders and must be completed before launch.
