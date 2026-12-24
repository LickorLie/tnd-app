// Supabase Edge Function: maakt een Stripe Checkout Session aan voor de
// eenmalige "verwijder advertenties" aankoop (€1,95).
//
// Vereiste secrets (instellen met: supabase secrets set NAAM=waarde):
//   STRIPE_SECRET_KEY   - sk_live_... of sk_test_... uit het Stripe dashboard
//   STRIPE_PRICE_ID     - price_... van een eenmalig (one-time) product van €1,95
//   SITE_URL            - https://www.lickorlie.com (zonder trailing slash)
//
// Deploy: supabase functions deploy create-checkout-session
import Stripe from 'npm:stripe@17';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', { apiVersion: '2024-06-20' });
const SITE_URL = Deno.env.get('SITE_URL') ?? 'https://www.lickorlie.com';
const PRICE_ID = Deno.env.get('STRIPE_PRICE_ID') ?? '';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (!PRICE_ID) throw new Error('STRIPE_PRICE_ID is not configured');

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{ price: PRICE_ID, quantity: 1 }],
      success_url: `${SITE_URL}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/?checkout=cancelled`,
      // Stripe custom_fields kent geen checkbox: keuzelijst i.p.v. stiekem iedereen inschrijven; staat los van het e-mailadres
      // dat Stripe al standaard in "Contact information" verzamelt.
      custom_fields: [
        {
          key: 'marketing_opt_in',
          label: { type: 'custom', custom: 'Keep me posted about new Lick or Lie projects 😈' },
          type: 'dropdown',
          dropdown: {
            options: [
              { label: 'Yes please', value: 'yes' },
              { label: 'No thanks', value: 'no' },
            ],
          },
          optional: true,
        },
      ],
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('create-checkout-session error', err);
    return new Response(JSON.stringify({ error: 'checkout_failed' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
