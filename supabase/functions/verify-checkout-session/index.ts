// Supabase Edge Function: controleert server-side of een Stripe Checkout Session
// echt betaald is, voordat de client de "ad-free" vlag mag zetten. Nooit op de
// client zelf vertrouwen voor dit soort beslissingen.
//
// Zelfde secrets als create-checkout-session (STRIPE_SECRET_KEY).
// Deploy: supabase functions deploy verify-checkout-session
import Stripe from 'npm:stripe@17';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', { apiVersion: '2024-06-20' });

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const { session_id } = await req.json();
    if (!session_id || typeof session_id !== 'string') throw new Error('missing session_id');

    const session = await stripe.checkout.sessions.retrieve(session_id);
    const paid = session.payment_status === 'paid';

    return new Response(JSON.stringify({ paid }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('verify-checkout-session error', err);
    return new Response(JSON.stringify({ paid: false, error: 'verify_failed' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
