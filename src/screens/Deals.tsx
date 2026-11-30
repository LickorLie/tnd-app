import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { track } from '../utils/analytics';
import { Place, PlaceCtl, matchesPlace, countryName } from '../utils/geo';
import { Deal, useDeals } from '../utils/deals';
import { ScreenTitle, SponsorCard } from '../components/ui';
import PlaceChip from '../components/PlaceChip';

const SECTIONS: { id: string; title: string; sub: string }[] = [
  { id: 'game', title: 'For your game night 🎲', sub: 'Props that make the dares even better' },
  { id: 'party', title: 'For the party 🖤', sub: 'Look the part at your next night out' },
  { id: 'meet', title: 'Meet people 🦄', sub: 'Find open-minded couples and singles' },
];

const isLogo = (src: string) => /logo/i.test(src);

const Img: React.FC<{ d: Deal; className: string }> = ({ d, className }) => (
  <div className={`relative bg-sponsor-line overflow-hidden ${className}`}>
    {d.image && (isLogo(d.image)
      ? <div className="w-full h-full bg-white flex items-center justify-center p-8"><img src={d.image} alt="" className="max-w-full max-h-full object-contain" /></div>
      : <img src={d.image} alt="" loading="lazy" className="w-full h-full object-cover" />)}
    {d.discount && <span className="absolute top-3 right-3 bg-rouge text-rouge-ink text-[13px] font-semibold px-2.5 py-1 rounded-full">{d.discount}</span>}
  </div>
);

const Meta: React.FC<{ d: Deal }> = ({ d }) => (
  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sponsor-text">
    <span className="px-2 py-0.5 rounded-full bg-sponsor-line">Ad</span>{d.brand && <span>{d.brand}</span>}
  </span>
);

const DealLink: React.FC<{ d: Deal; placement: string; children: React.ReactNode; className?: string }> = ({ d, placement, children, className = '' }) => (
  <a href={d.link} target="_blank" rel="noopener noreferrer sponsored"
    onClick={() => track('sponsor_click', { placement, sponsor: String(d.brand || d.title || '') + ' · ' + String(d.title || '') })}
    className={`block h-full rounded-card active:scale-[0.99] transition duration-[120ms] ${className}`}>
    {children}
  </a>
);

/* Grote kaart bovenaan */
const Featured: React.FC<{ d: Deal }> = ({ d }) => (
  <DealLink d={d} placement="deals_featured" className="mb-6">
    <SponsorCard>
      <Img d={d} className="aspect-[16/9]" />
      <div className="p-4">
        <p className="text-[12px] font-bold tracking-[0.12em] uppercase text-rouge-text mb-0.5">Pick of the week</p>
        <div className="font-serif text-[26px] font-[550] leading-[1.15]">{d.title}</div>
        {d.description && <p className="text-[15px] text-sponsor-muted mt-1.5">{d.description}</p>}
        {d.perk && <p className="flex items-start gap-1.5 text-[14px] font-semibold mt-2"><Check size={16} strokeWidth={2} className="text-ok shrink-0 mt-0.5" />{d.perk}</p>}
        <div className="flex items-center justify-between mt-4">
          <Meta d={d} />
          <span className="inline-flex items-center gap-1.5 h-11 px-5 rounded-btn bg-rouge text-rouge-ink font-semibold">{d.cta || 'Shop now'}<ArrowRight size={16} /></span>
        </div>
      </div>
    </SponsorCard>
  </DealLink>
);

/* Compacte kaart in een sectie: ±4 per scherm op een telefoon */
const Card: React.FC<{ d: Deal }> = ({ d }) => (
  <DealLink d={d} placement={`deals_${d.section || 'other'}`}>
    <SponsorCard className="h-full flex flex-col">
      <Img d={d} className="aspect-[4/3]" />
      <div className="px-3 py-2.5 flex-1 flex flex-col">
        <div className="font-semibold text-[14px] leading-snug line-clamp-2">{d.title}</div>
        <span className="mt-auto pt-1.5 flex items-center justify-between text-[12px]">
          <Meta d={d} /><ArrowRight size={14} className="text-rouge-text shrink-0" />
        </span>
      </div>
    </SponsorCard>
  </DealLink>
);

const Deals: React.FC<{ place: Place; onPlace: (p: Place) => void; ctl?: PlaceCtl }> = ({ place, onPlace, ctl }) => {
  const deals = useDeals();
  const list = (deals || []).filter(d => matchesPlace(d, place));
  const featured = list.find(d => d.featured);
  const rest = list.filter(d => d !== featured);
  const known = new Set(SECTIONS.map(s => s.id));
  const other = rest.filter(d => !d.section || !known.has(d.section));

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-2xl px-5 sm:px-6 pt-4 pb-8">
        <ScreenTitle sub={`Hand-picked for players in ${place.region || countryName(place.country)}`}>Deals 🎁</ScreenTitle>
        <PlaceChip place={place} onChange={onPlace} ctl={ctl} cta="Show deals" count={list.length} noun={['deal', 'deals']} />
        {!deals && <p className="text-muted py-8 text-center">Loading…</p>}
        {deals && !list.length && <p className="text-muted py-8 text-center">No deals for your region right now. Tap Reset or pick another country 📍</p>}

        {featured && <Featured d={featured} />}

        {SECTIONS.map(s => {
          const items = rest.filter(d => d.section === s.id);
          if (!items.length) return null;
          return (
            <section key={s.id} className="mb-6">
              <h2 className="font-serif text-[22px] font-[550] leading-tight">{s.title}</h2>
              <p className="text-[14px] text-muted mb-3">{s.sub}{items[0].perk && <> · <span className="text-ink font-medium">✓ {items[0].perk}</span></>}</p>
              <ul className="grid grid-cols-2 gap-3">
                {items.map(d => <li key={d.id}><Card d={d} /></li>)}
              </ul>
            </section>
          );
        })}

        {other.length > 0 && (
          <ul className="grid grid-cols-2 gap-3">
            {other.map(d => <li key={d.id}><Card d={d} /></li>)}
          </ul>
        )}
        <p className="text-[12px] text-muted mt-6">Ads: we may earn a small commission when you buy, at no extra cost to you. It keeps Lickorlie free.</p>
      </div>
    </div>
  );
};
export default Deals;
