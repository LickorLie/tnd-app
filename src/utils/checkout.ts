import { supabaseUrl } from './supabase';
import { setAdFree } from './adFree';
import { track } from './analytics';

const FUNCTIONS_URL = `${supabaseUrl}/functions/v1`;

// Stuurt de speler naar Stripe Checkout voor de eenmalige "verwijder advertenties" aankoop.
// Geeft false terug als het niet lukte, zodat de UI dat kan tonen i.p.v. stil te falen.
export const startAdFreeCheckout = async (): Promise<boolean> => {
  track('ad_free_checkout_start');
  try {
    const res = await fetch(`${FUNCTIONS_URL}/create-checkout-session`, { method: 'POST' });
    const data = await res.json();
    if (data.url) { window.location.href = data.url; return true; }
    console.error('No checkout url returned', data);
    return false;
  } catch (err) {
    console.error('Failed to start checkout', err);
    return false;
  }
};

// Na terugkomst van Stripe: controleert de sessie server-side en zet pas dan de vlag.
// Wordt bij het opstarten van de app één keer aangeroepen (zie App.tsx).
export const confirmAdFreeFromUrl = async () => {
  const params = new URLSearchParams(window.location.search);
  const status = params.get('checkout');
  const sessionId = params.get('session_id');

  if (status === 'success' && sessionId) {
    try {
      const res = await fetch(`${FUNCTIONS_URL}/verify-checkout-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      });
      const data = await res.json();
      if (data.paid) { setAdFree(true); track('ad_free_purchased'); }
    } catch (err) {
      console.error('Failed to verify checkout session', err);
    }
  } else if (status === 'cancelled') {
    track('ad_free_checkout_cancelled');
  }

  if (status) {
    // Query-parameters weghalen zodat een herlaad niet opnieuw probeert te verifiëren.
    const url = new URL(window.location.href);
    url.search = '';
    window.history.replaceState({}, '', url.toString());
  }
};

// "Herstel aankoop": speler vult het e-mailadres van hun Stripe-checkout in, geen
// account of wachtwoord nodig. Geeft terug of er een betaalde aankoop is gevonden.
export const restorePurchase = async (email: string): Promise<boolean> => {
  try {
    const res = await fetch(`${FUNCTIONS_URL}/restore-purchase`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (data.paid) { setAdFree(true); track('ad_free_restored'); }
    return !!data.paid;
  } catch (err) {
    console.error('Failed to restore purchase', err);
    return false;
  }
};
