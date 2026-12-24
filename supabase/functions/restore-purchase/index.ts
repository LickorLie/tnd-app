// Supabase Edge Function: "herstel aankoop" zonder login. Een speler die
// `ad_free_v1` kwijtraakte (nieuw toestel, cache gewist, andere browser) vult
// hier hetzelfde e-mailadres in dat ze bij de Stripe-checkout gebruikten, en
// krijgt hun ad-free status terug als er een betaalde aankoop voor dat adres
// bestaat — geen account, geen wachtwoord, geen handmatig in Stripe zoeken.
//
// Zelfde standaard-secrets als verify-checkout-session (SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY).
// Deploy: supabase functions deploy restore-purchase
import { createClient } from 'jsr:@supabase/supabase-js@2';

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
    const { email } = await req.json();
    if (!email || typeof email !== 'string') throw new Error('missing email');
    // Alleen een echt adres: % en * zijn jokertekens in ilike en zouden elk adres laten matchen
    const address = email.trim();
    if (address.length > 254 || !/^[^\s@%*,()\\]+@[^\s@%*,()\\]+\.[^\s@%*,()\\]+$/.test(address)) throw new Error('invalid email');

    const { data, error } = await supabase
      .from('purchases')
      .select('id')
      .ilike('email', address.replace(/_/g, '\\_'))
      .limit(1);

    if (error) throw error;

    return new Response(JSON.stringify({ paid: (data?.length ?? 0) > 0 }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('restore-purchase error', err);
    return new Response(JSON.stringify({ paid: false, error: 'restore_failed' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
