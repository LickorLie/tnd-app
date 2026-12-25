import React, { useState } from 'react';
import { ChevronRight, ChevronLeft, Mail, BookOpen, ShieldCheck, Lock, Palette, Heart, AlertCircle, Sparkles, Check } from 'lucide-react';
import { getLookPref, setLookPref, LookPref } from '../utils/theme';
import { supabase } from '../utils/supabase';
import { track } from '../utils/analytics';
import { Btn, ScreenTitle, Segmented } from '../components/ui';
import { startAdFreeCheckout, restorePurchase } from '../utils/checkout';

type Page = 'menu' | 'about' | 'contact' | 'rules' | 'adults' | 'privacy' | 'look';

const Contact: React.FC = () => {
  const [form, setForm] = useState({ name: '', email: '', message: '', type: 'idea' });
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const field = 'w-full h-12 px-3.5 rounded-field bg-paper border border-sand-strong placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus';

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    const { error } = await supabase.from('contact').insert([form]);
    if (error) { setState('error'); return; }
    track('contact_submit', { type: form.type });
    setState('done');
    setForm({ name: '', email: '', message: '', type: 'idea' });
  };

  if (state === 'done') return <p className="py-8 text-center font-serif t-display text-[24px]">Thank you! We'll get back to you soon 💌</p>;
  return (
    <form onSubmit={submit} className="space-y-3">
      <Segmented value={form.type} onChange={v => setForm({ ...form, type: v })}
        options={[{ value: 'idea', label: 'Idea' }, { value: 'feedback', label: 'Feedback' }, { value: 'partner', label: 'Partner' }]} />
      <input required maxLength={100} aria-label="Name" placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={field} />
      <input required type="email" aria-label="Email" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={field} />
      <textarea required rows={5} maxLength={4000} aria-label="Your message" placeholder="Your message" value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} className={`${field} h-auto py-3`} />
      {state === 'error' && <p className="flex items-center gap-1 text-[13px] text-rouge-text"><AlertCircle size={14} />Something went wrong. Please try again later.</p>}
      <Btn variant="primary" full type="submit" disabled={state === 'sending'}>Send</Btn>
    </form>
  );
};

const Rules: React.FC = () => (
  <div className="space-y-4 text-[16px] leading-relaxed">
    {[
      ['Truth 🤭', 'Answer honestly. The whole truth, nothing but the truth.'],
      ['Dare 😈', 'Do it with full commitment, or use a pass or joker.'],
      ['Pass', 'You have two. No is a full answer — but it costs you a shot 🥃 or something else mind-expanding.'],
      ['Joker', 'One per game, free to use. Skip any card, no questions asked, no consequence.'],
      ['Timer', 'Some dares have a timer. Start it when you are ready.'],
      ['Levels', 'Sweet 🍒 → Hot 🌶️ → Sexy 🍑 → Spicy 🥵 → Wet & Wild 💦. The game gets bolder as you play.'],
      ['Consent', 'Only if you both want to. Anyone can stop at any time. Agree on a safeword before you start.'],
    ].map(([t, d]) => (
      <div key={t} className="border-b border-sand pb-3"><h2 className="font-serif text-[22px] t-display">{t}</h2><p className="text-muted">{d}</p></div>
    ))}
  </div>
);

/* Het verhaal van de makers */
const About: React.FC<{ onPlay: () => void }> = ({ onPlay }) => (
  <div className="text-[16px] leading-relaxed">
    <div className="about-cards" aria-hidden="true"><i className="mini-card -rotate-[10deg]">T</i><i className="mini-card is-dare rotate-[8deg]">S</i></div>
    <h2 className="font-serif text-[26px] t-display leading-tight mb-3">Her idea. His code.</h2>
    <div className="space-y-3">
      <p>We're Thomas A. & Scarlett, a couple who love a good party. Big Little Secrets is one of our favourites, and we've shared plenty of adventures along the way.</p>
      <p>Scarlett came up with Lick or Lie and knew exactly how it should look. Thomas built it for her.</p>
    </div>
    <h2 className="font-serif text-[22px] t-display mt-6 mb-1">Why a game?</h2>
    <p>Because the first half hour can be awkward. You're at someone's place, everyone's curious, and nobody wants to go first. A card or a bottle does it for you. It breaks the ice, builds the tension and gets everyone laughing.</p>
    <h2 className="font-serif text-[22px] t-display mt-6 mb-1">Do we play it ourselves?</h2>
    <div className="space-y-3">
      <p>Of course. Lovers is for our nights in, just the two of us. Playing something intimate together is half the fun.</p>
      <p>And Spicy? Maybe. Maybe not. Ask us at the next party. 😏</p>
      <p>Where your night goes is up to you.</p>
    </div>
    <p className="font-serif italic text-[22px] mt-5 mb-6">Thomas A. & Scarlett</p>
    <Btn variant="primary" full onClick={onPlay}>Start a game</Btn>
  </div>
);

const Adults: React.FC = () => (
  <div className="space-y-3 text-[16px] leading-relaxed">
    <p>Lick or Lie is made for adults only. Every player must be 18 or older.</p>
    <p className="text-muted">The cards contain sexual content. Play with people you trust, respect every boundary, and stop whenever someone wants to.</p>
  </div>
);

const Privacy: React.FC = () => (
  <div className="space-y-3 text-[16px] leading-relaxed">
    <p>Player names, genders and who they want dares with stay on your device. We never store them.</p>
    <p><button onClick={() => window.dispatchEvent(new Event('open-cookie-settings'))} className="underline underline-offset-4 font-medium">Cookie settings 🍪</button></p>
    <p className="text-muted">With your permission we use Google Analytics cookies to count anonymous game events (for example: a game started, a level was reached). To show deals and events near you, we read only your country from your connection; your chosen region stays on your device. Messages you send through the contact form are only used to reply to you. When you add a party or send us a tip, we only use your contact details to reach you about it, and only we can see them.</p>
    <p className="text-muted">When you search for a city, the letters you type go to OpenStreetMap to find the place. When you remove ads, Stripe handles the payment; we keep your email address so you can restore your purchase.</p>
  </div>
);

/* Look: Nightfire (standaard), Silk of Auto */
const SWATCH: Record<'nightfire' | 'silk', [string, string, string]> = {
  nightfire: ['#130A10', '#2A0F1F', '#E11D48'],
  silk: ['#FBF4EC', '#FDFBF7', '#C43D5C'],
};
const Swatch: React.FC<{ t: 'nightfire' | 'silk' }> = ({ t }) => {
  const [bg, card, acc] = SWATCH[t];
  return (
    <span className="block w-24 h-16 rounded-btn border border-sand p-2" style={{ background: bg }}>
      <span className="block h-full rounded-[6px] p-1.5" style={{ background: card }}><span className="block w-6 h-1.5 rounded-full" style={{ background: acc }} /></span>
    </span>
  );
};
const Look: React.FC = () => {
  const [pref, setPref] = useState<LookPref>(getLookPref());
  const pick = (p: LookPref) => { setPref(p); setLookPref(p); };
  return (
    <div className="space-y-4">
      <Segmented value={pref} onChange={pick} options={[{ value: 'nightfire', label: 'Nightfire' }, { value: 'silk', label: 'Silk' }, { value: 'auto', label: 'Auto' }]} />
      <div className="flex gap-3">
        <div className="text-center text-[13px] text-muted space-y-1"><Swatch t="nightfire" /><span>Nightfire</span></div>
        <div className="text-center text-[13px] text-muted space-y-1"><Swatch t="silk" /><span>Silk</span></div>
      </div>
      <p className="text-[15px] text-muted">Nightfire is the default. Auto follows your device.</p>
    </div>
  );
};

const RestorePurchase: React.FC<{ onRestored: () => void }> = ({ onRestored }) => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'checking' | 'not_found'>('idle');

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="text-[13px] text-muted underline underline-offset-2 mt-1">
        Already paid? Restore via email
      </button>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('checking');
    const found = await restorePurchase(email);
    if (found) onRestored();
    else setState('not_found');
  };

  return (
    <form onSubmit={submit} className="mt-1 flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          required
          type="email"
          aria-label="Email used at checkout" placeholder="Email used at checkout"
          value={email}
          onChange={e => { setEmail(e.target.value); setState('idle'); }}
          className="flex-1 h-10 px-3 text-[14px] rounded-field bg-paper border border-sand-strong placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus"
        />
        <Btn disabled={state === 'checking'} type="submit">{state === 'checking' ? '…' : 'Restore'}</Btn>
      </div>
      {state === 'not_found' && <p className="text-[13px] text-rouge-text">No purchase found for that email.</p>}
    </form>
  );
};

const More: React.FC<{ adFree?: boolean; onAdFreeChange?: (v: boolean) => void; onPlay: () => void }> = ({ adFree = false, onAdFreeChange, onPlay }) => {
  const [page, setPage] = useState<Page>('menu');
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState(false);
  const buy = async () => {
    setBuying(true); setBuyError(false);
    const ok = await startAdFreeCheckout();
    if (!ok) { setBuying(false); setBuyError(true); }
  };
  const items: { id: Page; label: string; Icon: React.FC<{ size?: number; strokeWidth?: number }> }[] = [
    { id: 'about', label: 'About us', Icon: Heart },
    { id: 'contact', label: 'Contact', Icon: Mail },
    { id: 'rules', label: 'Game rules', Icon: BookOpen },
    { id: 'adults', label: '18+ only', Icon: ShieldCheck },
    { id: 'privacy', label: 'Privacy', Icon: Lock },
    { id: 'look', label: 'Look', Icon: Palette },
  ];
  const title = page === 'about' ? 'Who are we?' : items.find(i => i.id === page)?.label;
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-xl px-5 sm:px-6 pt-4 pb-8">
        {page === 'menu' ? (
          <>
            <ScreenTitle>More</ScreenTitle>
            <div className="mb-4 rounded-card border border-sand bg-paper p-4">
              <div className="flex items-center gap-3">
                {adFree ? (
                  <>
                    <Check size={20} strokeWidth={1.5} className="text-rouge-display shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium">Ad-free</div>
                      <div className="text-[13px] text-muted">No more ads or bonus rounds. Thank you!</div>
                    </div>
                  </>
                ) : (
                  <>
                    <Sparkles size={20} strokeWidth={1.5} className="text-rouge-display shrink-0" />
                    <div className="flex-1">
                      <div className="font-medium">Remove ads</div>
                      <div className="text-[13px] text-muted">One-time, €1.95 — no more ads between levels.</div>
                    </div>
                    <Btn variant="primary" disabled={buying} onClick={buy}>
                      {buying ? '…' : '€1.95'}
                    </Btn>
                  </>
                )}
              </div>
              {!adFree && buyError && (
                <p className="text-[13px] text-rouge-text mt-2">Checkout couldn't start. Please try again later.</p>
              )}
              {!adFree && <RestorePurchase onRestored={() => onAdFreeChange?.(true)} />}
            </div>
            <ul className="bg-paper border border-sand rounded-card divide-y divide-sand overflow-hidden">
              {items.map(({ id, label, Icon }) => (
                <li key={id}>
                  <button onClick={() => setPage(id)} className="w-full flex items-center gap-3 px-4 h-14 text-left hover:bg-paper-hover transition duration-[120ms]">
                    <Icon size={20} strokeWidth={1.5} /><span className="flex-1 font-medium">{label}</span><ChevronRight size={18} strokeWidth={1.5} className="text-muted" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-[13px] text-muted mt-6">Lick or Lie · lickorlie.com</p>
          </>
        ) : (
          <>
            <button onClick={() => setPage('menu')} className="flex items-center gap-1 text-muted text-[15px] mb-2 hover:text-ink"><ChevronLeft size={18} strokeWidth={1.5} />More</button>
            <ScreenTitle>{title}</ScreenTitle>
            {page === 'about' && <About onPlay={onPlay} />}
            {page === 'contact' && <Contact />}
            {page === 'rules' && <Rules />}
            {page === 'adults' && <Adults />}
            {page === 'privacy' && <Privacy />}
            {page === 'look' && <Look />}
          </>
        )}
      </div>
    </div>
  );
};

export default More;
