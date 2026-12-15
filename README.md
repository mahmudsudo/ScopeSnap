# ScopeSnap

Turn client briefs into structured freelance proposals with deliverables, exclusions, milestones, suggested pricing, terms and next steps.

## Stack
React + TypeScript + Vite frontend; Express API; OpenAI-compatible chat completions; browser print-to-PDF; Render single-service deployment.

## Local setup
```bash
npm install
cp .env.example .env
# Add OPENAI_API_KEY to .env
npm run dev
```
Vite proxies `/api` requests to Express on port 8787. Without an AI key, set `DEMO_MODE=true` for a clearly labelled sample generator.

## Render
Connect this repository as a Web Service. The included render.yaml configures `npm install && npm run build`, `npm start`, and `/api/health`. Add `OPENAI_API_KEY` in Render's environment settings and set `DEMO_MODE=false`. Add hosted checkout URLs after payment products are configured.

## Environment
- `OPENAI_API_KEY`: server-side AI provider key (never expose in VITE_ variables)
- `OPENAI_MODEL`: defaults to gpt-4o-mini
- `OPENAI_BASE_URL`: optional compatible provider endpoint
- `DEMO_MODE`: clearly labelled sample fallback
- `CHECKOUT_URL_STARTER`, `CHECKOUT_URL_PRO`, `CHECKOUT_URL_AGENCY`: hosted checkout links

## MVP boundaries
No authentication or cloud proposal history. No server-enforced free quota; browser storage counters are not billing controls. Checkout redirects to configured hosted payment links only; payment processing and webhook verification are not included. Add auth, server-side usage metering, verified payment webhooks, retention controls and legal review before scaling. AI-generated scope, prices and terms are drafts; review before sending. Briefs are transmitted to your configured AI provider. Privacy and terms pages are placeholders and must be completed before launch.