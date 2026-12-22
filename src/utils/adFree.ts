// Eenmalige aankoop "verwijder advertenties" (€1,95). Vlag wordt lokaal op dit
// apparaat bewaard, net als age_confirmed/players elders in de app. Bevestiging
// van de echte betaling gebeurt server-side (zie utils/checkout.ts); hier wordt
// alleen het resultaat opgeslagen zodra dat bevestigd is.
const KEY = 'ad_free_v1';

export const isAdFree = (): boolean => {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
};

export const setAdFree = (value: boolean) => {
  try { localStorage.setItem(KEY, value ? '1' : '0'); } catch { /* ignore */ }
};
