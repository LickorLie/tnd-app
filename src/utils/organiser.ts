import { supabaseUrl } from './supabase';

/* Feesten aanleveren en beheren (Edge Function 'organiser') */
const KEY = 'organiser_session';
export const session = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
const keep = (s: string) => { try { if (s) localStorage.setItem(KEY, s); else localStorage.removeItem(KEY); } catch { /* ignore */ } };

export class ApiError extends Error { constructor(public code: string) { super(code); } }
export async function api<T = { ok: boolean }>(action: string, body: object = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${supabaseUrl}/functions/v1/organiser`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, session: session() || undefined, ...body }), signal: AbortSignal.timeout(45000) });
  } catch { throw new ApiError('offline'); }
  const d = await r.json().catch(() => ({ error: 'server' }));
  if (d.error === 'session') keep('');
  if (!r.ok || d.error) throw new ApiError(d.error || 'server');
  return d;
}
const TEXT: Record<string, string> = {
  other: 'Tell us what it is.', offline: "Couldn't connect. Check your internet and try again.", limit: "That's a lot in one hour. Please try again later.",
  no_email: 'Add your email address, so we can tell you when it is online.', email: "This email address doesn't look right.", url: "This link doesn't look right. Copy it from your browser.",
  title: 'Add a name.', city: 'Choose a city from the list.', dates: 'Every date needs a day and a city.', interval: 'Fill in a number from 1 to 99.', no_place: "We found parties, but no city with them. Please use the form: there you can add a city for every date.", date: 'Choose a date from today on.', ends: 'The last day has to be after the first day.',
  social: "We can't read Instagram, Facebook or Linktree. Use the agenda on your own website.", file: "This is an image or PDF. We need a page with the parties as text.",
  blocked: "This website doesn't allow us to read the page.", unreachable: "We couldn't open this page. Is it public?", empty: 'We opened the page, but found no parties with a full date we can read.',
  mail_off: "We can't send sign-in links right now. Please use the form for now.", token: 'This sign-in link was already used or has expired. Ask for a new one.',
  session: 'You were signed out. Please sign in again.', owner: "This party isn't linked to your account.",
};
export const say = (e: unknown) => TEXT[(e as ApiError)?.code] || 'Something went wrong. Please try again later.';

/* Inloglink uit de mail: #org=... Eenmalig, en direct uit de adresbalk zodat hij nergens blijft staan */
const m = typeof location !== 'undefined' ? location.hash.match(/^#org=([\da-f]{64})$/) : null;
const token = m?.[1];
export const openAdd = !!token || (typeof location !== 'undefined' && new URLSearchParams(location.search).has('add'));
if (token) history.replaceState(null, '', location.pathname + location.search);
let login: Promise<void> | null = null;
export const finishLogin = () => (token ? (login ??= api<{ session: string }>('verify', { token }).then(d => keep(d.session))) : null);
export const signOut = async () => { await api('logout').catch(() => {}); keep(''); };

export type MyEvent = { id: string; title: string; starts_at: string; ends_on: string | null; venue: string | null; city: string | null; country: string | null; region: string | null; lat: number | null; lng: number | null; url: string | null; description: string | null; spice_level: number | null; category: string | null; clicks: number; feed: boolean };
export type Me = { email: string; name: string | null; phone: string | null; events: MyEvent[]; waiting: { id: string; title: string; status: string; reply: string | null; change_of: string | null; local_start: string | null }[]; feeds: { id: string; url: string; status: string; last_count: number | null; last_problem: string | null }[] };
