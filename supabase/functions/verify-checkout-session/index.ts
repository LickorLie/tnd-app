// Supabase Edge Function: controleert server-side of een Stripe Checkout Session
// echt betaald is, voordat de client de "ad-free" vlag mag zetten. Nooit op de
// client zelf vertrouwen voor dit soort beslissingen.
//
// Slaat een geslaagde aankoop ook op in de `purchases`-tabel (e-mail + sessie-ID),
// zodat een speler die later `ad_free_v1` kwijtraakt (nieuw toestel, cache gewist)
// zichzelf kan herstellen via /restore-purchase, zonder dat iemand in Stripe hoeft
// te zoeken — zie restore-purchase/index.ts.
//
// Zelfde secrets als create-checkout-session (STRIPE_SECRET_KEY), plus de
// standaard SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY die elke edge function al heeft.
// Deploy: supabase functions deploy verify-checkout-session
import Stripe from 'npm:stripe@17';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', { apiVersion: '2024-06-20' });
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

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

    if (paid) {
      const email = session.customer_details?.email;
      const optIn = session.custom_fields?.find(f => f.key === 'marketing_opt_in')?.dropdown?.value === 'yes';
      if (email) {
        const { error } = await supabase.from('purchases').upsert(
          {
            email,
            stripe_session_id: session.id,
            stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id ?? null,
            marketing_opt_in: optIn,
          },
          { onConflict: 'stripe_session_id' },
        );
        if (error) console.error('Failed to store purchase', error);
      }
    }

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
