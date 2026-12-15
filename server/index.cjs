const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 8787;

app.use(cors());
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, buffer) => {
    req.rawBody = Buffer.from(buffer);
  }
}));

function sample(x) {
  const total = Number(x.budget) > 0 ? Number(x.budget) : 1800;
  const currency = x.currency || 'USD';
  const website = x.brief.toLowerCase().includes('website');
  const names = ['Discovery & planning', 'Design & direction', 'Build & review', 'Launch & handover'];
  const weights = [.2, .3, .35, .15];
  const milestones = names.map((name, i) => ({
    name,
    description: ['Confirm requirements and delivery plan.', 'Create and review design direction.', 'Implement agreed scope and feedback.', 'Complete QA and hand over deliverables.'][i],
    amount: Math.round(total * weights[i]),
    timing: ['Week 1', 'Week 2', 'Week 3', 'Final week'][i]
  }));
  milestones[3].amount += total - milestones.reduce((s, m) => s + m.amount, 0);
  return {
    title: website ? 'Website Design & Development Proposal' : 'Project Proposal',
    summary: 'A focused engagement to deliver the outcomes in the project brief, with clear milestones, agreed deliverables and review points.',
    clientName: x.clientName || 'Your client',
    providerName: x.providerName || 'Your business',
    currency,
    total,
    duration: '3–4 weeks',
    deliverables: website
      ? ['Discovery and sitemap', 'Responsive website design', 'Website development and requested functionality', 'Mobile and cross-browser QA', 'Launch support and handover']
      : ['Discovery and kickoff', 'Requirements and delivery plan', 'Design and implementation', 'Quality assurance and revisions', 'Final handover'],
    exclusions: ['Third-party subscriptions, hosting and domain costs', 'Work not listed in the agreed deliverables', 'Ongoing support beyond handover'],
    milestones,
    terms: ['A kickoff payment is required before work begins.', 'The client provides required content and feedback on schedule.', 'Two consolidated revision rounds are included.', 'Out-of-scope changes are estimated separately.'],
    nextSteps: ['Review and confirm scope and timeline.', 'Approve the proposal and arrange kickoff payment.', 'Share required assets, content and access.']
  };
}

app.get('/api/health', (_q, r) => r.json({
  ok: true,
  service: 'scopesnap-api',
  aiConfigured: !!process.env.OPENAI_API_KEY,
  paymentsConfigured: !!process.env.PAYSTACK_SECRET_KEY
}));

app.post('/api/generate', async (req, res) => {
  const { brief, clientName = '', providerName = '', currency = 'USD', budget = '', tone = 'Confident and professional' } = req.body || {};
  if (typeof brief !== 'string' || brief.trim().length < 25) return res.status(400).json({ error: 'Please provide a project brief with at least 25 characters.' });
  if (brief.length > 12000) return res.status(400).json({ error: 'Please keep the brief under 12,000 characters.' });
  const input = { brief: brief.trim(), clientName: String(clientName).slice(0, 120), providerName: String(providerName).slice(0, 120), currency, budget, tone };
  if (!process.env.OPENAI_API_KEY) {
    if (process.env.DEMO_MODE === 'true') return res.json({ proposal: sample(input), demo: true });
    return res.status(503).json({ error: 'AI generation is not configured. Add OPENAI_API_KEY in Render environment variables.' });
  }
  try {
    const ai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: process.env.OPENAI_BASE_URL || undefined });
    const result = await ai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: .4,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Create a commercially sensible freelance project proposal. Return JSON with title,summary,clientName,providerName,currency,total(number),duration,deliverables(string[]),exclusions(string[]),milestones(array of {name,description,amount(number),timing}),terms(string[]),nextSteps(string[]). Pricing is a suggested draft, not market validated. Milestone amounts must add exactly to total. Never invent credentials or guarantees.' },
        { role: 'user', content: JSON.stringify({ ...input, instruction: 'Write in a ' + tone + ' tone. Suggested budget ' + budget + ' ' + currency + '.' }) }
      ]
    });
    const raw = result.choices[0]?.message?.content;
    if (!raw) throw Error('Empty AI response');
    const proposal = JSON.parse(raw);
    for (const key of ['title', 'summary', 'deliverables', 'exclusions', 'milestones', 'terms', 'nextSteps']) {
      if (proposal[key] == null) throw Error('Incomplete AI response');
    }
    proposal.clientName = proposal.clientName || input.clientName || 'Your client';
    proposal.providerName = proposal.providerName || input.providerName || 'Your business';
    proposal.currency = proposal.currency || currency;
    res.json({ proposal, demo: false });
  } catch (e) {
    console.error('AI generation failed', e.message);
    res.status(502).json({ error: 'Proposal generation failed. Check AI provider settings and try again.' });
  }
});

async function paystackRequest(endpoint, options = {}) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) throw new Error('Paystack is not configured. Add PAYSTACK_SECRET_KEY in Render.');
  const response = await fetch('https://api.paystack.co' + endpoint, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + secret,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const result = await response.json();
  if (!response.ok || !result.status) throw new Error(result.message || 'Paystack request failed');
  return result.data;
}

const paidPlans = {
  pro: process.env.PAYSTACK_PLAN_PRO_CODE,
  agency: process.env.PAYSTACK_PLAN_AGENCY_CODE
};

app.post('/api/checkout', async (req, res) => {
  const plan = String(req.body?.plan || '').toLowerCase();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!['pro', 'agency'].includes(plan)) return res.status(400).json({ error: 'Choose the Pro or Agency plan. Starter is free.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (!paidPlans[plan]) return res.status(503).json({ error: 'The ' + plan + ' subscription plan has not been configured in Paystack yet.' });
  try {
    const appUrl = (process.env.APP_URL || '').replace(/\/$/, '');
    if (!appUrl.startsWith('https://')) return res.status(503).json({ error: 'Set APP_URL to the public HTTPS ScopeSnap address in Render.' });
    const data = await paystackRequest('/transaction/initialize', {
      method: 'POST',
      body: JSON.stringify({
        email,
        plan: paidPlans[plan],
        callback_url: appUrl + '/?payment=callback',
        metadata: { product: 'ScopeSnap', plan }
      })
    });
    res.json({ url: data.authorization_url, reference: data.reference });
  } catch (error) {
    console.error('Paystack checkout initialization failed:', error.message);
    res.status(502).json({ error: 'Could not start checkout. Check Paystack test configuration and plan codes.' });
  }
});

app.get('/api/paystack/verify', async (req, res) => {
  const reference = String(req.query.reference || '');
  if (!/^[a-zA-Z0-9.=-]{8,100}$/.test(reference)) return res.status(400).json({ error: 'Invalid payment reference.' });
  try {
    const data = await paystackRequest('/transaction/verify/' + encodeURIComponent(reference));
    const expectedCurrency = process.env.PAYSTACK_CURRENCY || 'NGN';
    if (data.status !== 'success' || data.currency !== expectedCurrency || data.metadata?.product !== 'ScopeSnap') {
      return res.status(400).json({ verified: false, error: 'Payment could not be verified for ScopeSnap.' });
    }
    res.json({ verified: true, status: data.status, reference: data.reference, plan: data.metadata?.plan || null, amount: data.amount, currency: data.currency, customerEmail: data.customer?.email || null });
  } catch (error) {
    console.error('Paystack verification failed:', error.message);
    res.status(502).json({ verified: false, error: 'Unable to verify payment right now.' });
  }
});

app.post('/api/paystack/webhook', (req, res) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  const signature = req.headers['x-paystack-signature'];
  if (!secret || !signature || !req.rawBody) return res.sendStatus(401);
  const expected = crypto.createHmac('sha512', secret).update(req.rawBody).digest('hex');
  const supplied = Buffer.from(String(signature), 'utf8');
  const calculated = Buffer.from(expected, 'utf8');
  if (supplied.length !== calculated.length || !crypto.timingSafeEqual(supplied, calculated)) return res.sendStatus(401);

  const event = req.body?.event;
  if (event === 'charge.success' || event === 'subscription.create' || event === 'invoice.payment_failed' || event === 'subscription.disable' || event === 'subscription.not_renew') {
    console.log('Verified Paystack event:', event);
  }
  // Acknowledge only after signature validation. Account entitlements require user authentication and persistent storage.
  return res.sendStatus(200);
});

app.use(express.static(path.join(__dirname, '..', 'dist')));
app.get('*', (req, res, next) => req.path.startsWith('/api/') ? next() : res.sendFile(path.join(__dirname, '..', 'dist', 'index.html')));
app.listen(port, () => console.log('ScopeSnap listening on ' + port));
