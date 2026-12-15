require('dotenv').config();

const secret = process.env.PAYSTACK_SECRET_KEY;
if (!secret) {
  console.error('Missing PAYSTACK_SECRET_KEY. Add your Paystack TEST secret key to .env first.');
  process.exit(1);
}

async function createPlan(name, amount) {
  const response = await fetch('https://api.paystack.co/plan', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'ScopeSnap ' + name,
      description: 'ScopeSnap ' + name + ' monthly subscription',
      amount,
      interval: 'monthly',
      currency: 'NGN',
      send_invoices: true,
      send_sms: false
    })
  });
  const result = await response.json();
  if (!response.ok || !result.status) throw new Error(name + ' plan creation failed: ' + (result.message || response.statusText));
  return result.data;
}

(async () => {
  try {
    console.log('Creating NGN monthly plans in the Paystack mode matching your supplied key...');
    const pro = await createPlan('Pro', 1500000);
    console.log('\\nPRO: ₦15,000/month | ' + pro.plan_code);
    const agency = await createPlan('Agency', 3000000);
    console.log('AGENCY: ₦30,000/month | ' + agency.plan_code);
    console.log('\\nAdd these to Render Environment:');
    console.log('PAYSTACK_PLAN_PRO_CODE=' + pro.plan_code);
    console.log('PAYSTACK_PLAN_AGENCY_CODE=' + agency.plan_code);
    console.log('PAYSTACK_CURRENCY=NGN');
    console.log('\\nUse a TEST secret key only. Never commit or share it.');
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
})();