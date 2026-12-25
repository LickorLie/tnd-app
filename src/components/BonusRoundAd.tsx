import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { supabase } from '../utils/supabase';
import { SponsorCard, Wordmark, Btn, LEVEL_EMOJI } from './ui';
import { track } from '../utils/analytics';
import { GameLevel, Player } from '../types';
import { getValidInteractionPartners } from '../utils/interactionRules';
import { pickBonusDare, SOLO_BONUS_DARE } from '../data/bonusDares';
import { startAdFreeCheckout } from '../utils/checkout';

interface BonusRoundAdProps {
  level: GameLevel; // bij een level-up: het nieuwe level
  up: boolean; // false = losse bonusronde tussendoor
  actor: Player;
  players: Player[];
  onComplete: (penalty: 'none' | 'pass' | 'drink') => void;
}

const DEFAULT_AD_SECONDS = 10;

const BonusRoundAd: React.FC<BonusRoundAdProps> = ({ level, up, actor, players, onComplete }) => {
  const [adSeconds, setAdSeconds] = useState(DEFAULT_AD_SECONDS);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_AD_SECONDS);
  const [adData, setAdData] = useState<any>(null);
  const [penalty, setPenalty] = useState<'none' | 'pass' | 'drink' | null>(null);
  // De aftelklok hieronder start één keer; via deze ref ziet hij ook een keuze die later is gemaakt
  const penaltyRef = useRef<'none' | 'pass' | 'drink'>('none');
  const choose = (p: 'pass' | 'drink') => { penaltyRef.current = p; setPenalty(p); setChoosing(false); setStarted(true); };
  // De tijd loopt pas als de spelers er klaar voor zijn
  const [started, setStarted] = useState(false);
  const [choosing, setChoosing] = useState(false);

  const partner = useMemo(() => {
    const valid = getValidInteractionPartners(actor, players);
    return valid.length ? valid[Math.floor(Math.random() * valid.length)] : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actor, players]);

  const dareText = useMemo(() => {
    const raw = pickBonusDare(level);
    if (!raw) return null;
    return partner ? raw.replace(/\[partner\]/g, partner.name) : SOLO_BONUS_DARE;
  }, [level, partner]);

  const [adReady, setAdReady] = useState(false);

  useEffect(() => {
    track('bonus_round_shown', { level, level_up: up, has_partner: !!partner });
    const fetchAdData = async () => {
      // Meerdere fullscreen-sponsors mogelijk: willekeurig er één kiezen (zwaarder
      // betalende/langere ads duwen via `sort`), i.p.v. .single() dat crasht zodra
      // er meer dan 1 rij is_fullscreen=true heeft.
      const { data, error } = await supabase
        .from('sponsors')
        .select('*')
        .eq('is_fullscreen', true)
        .order('sort', { ascending: true, nullsFirst: false });
      if (error) {
        console.error('Error fetching ad data:', error);
      } else if (data && data.length > 0) {
        const chosen = data[Math.floor(Math.random() * data.length)];
        setAdData(chosen);
        setAdSeconds(chosen.duration_seconds || DEFAULT_AD_SECONDS);
        track('sponsor_view', { placement: 'bonus_round', sponsor: String(chosen?.title ?? '') });
      }
      setAdReady(true);
    };
    fetchAdData().catch(() => setAdReady(true));
    const slow = setTimeout(() => setAdReady(true), 5000); // traag internet mag het spel niet blokkeren
    return () => clearTimeout(slow);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!adReady || !started) return;
    let left = adSeconds;
    let done: ReturnType<typeof setTimeout>;
    setTimeLeft(left);
    const timer = setInterval(() => {
      left -= 1;
      setTimeLeft(left);
      if (left > 0) return;
      clearInterval(timer);
      track('bonus_round_done', { level, penalty: penaltyRef.current });
      done = setTimeout(() => onComplete(penaltyRef.current), 400);
    }, 1000);
    return () => { clearInterval(timer); clearTimeout(done); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adReady, started]);

  const handleAdClick = () => {
    if (!adData) return;
    track('sponsor_click', { placement: 'bonus_round', sponsor: String(adData.title ?? '') });
  };

  return (
    <motion.div initial={{ opacity: 1 }} className="fixed inset-0 z-50 flex flex-col bg-cream">
      <div className="h-[3px] bg-sand">
        <motion.div className="h-full bg-rouge-display" initial={{ width: '100%' }} animate={{ width: adReady && started ? '0%' : '100%' }} transition={{ duration: adSeconds, ease: 'linear' }} />
      </div>
      <div className="flex items-center justify-between px-5 h-14">
        <Wordmark className="text-[22px]" />
        <span className="text-[13px] font-semibold text-muted tnum">{started ? timeLeft : adSeconds}s</span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-5 p-5 overflow-y-auto">
        {/* Bonus-ronde kaart: dare die loopt zolang de ad duurt */}
        <div className="w-full max-w-md rounded-card bg-blush p-5 text-center">
          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-paper text-ink mb-2">
            {up ? `Level up: ${level} ${LEVEL_EMOJI[level]}` : `Bonus round ${LEVEL_EMOJI[level]}`}
          </span>
          {penalty ? (
            <p className="font-serif text-[20px] leading-snug text-on-soft">
              {penalty === 'pass' ? `${actor.name} uses a pass. No dare, but you still have to sit through the ad 😏` : `${actor.name} takes a shot instead of the dare 🥃`}
            </p>
          ) : (
            <p className="font-serif text-[20px] leading-snug text-on-soft">
              <b>{actor.name}</b>: {dareText}
            </p>
          )}
          {!started && !choosing && (
            <Btn variant="primary" full className="mt-4" disabled={!adReady} onClick={() => { setStarted(true); track('bonus_round_start', { level }); }}>{adReady ? `Ready? Start ${adSeconds} seconds` : 'One moment…'}</Btn>
          )}
          {started && !penalty && <p className="mt-3 font-serif t-display text-[34px] leading-none tnum text-on-soft" role="timer">{timeLeft}</p>}
          {!penalty && !choosing && (
            <button onClick={() => setChoosing(true)} className="mt-2 min-h-[44px] px-3 text-[13px] underline text-muted">
              Rather not?
            </button>
          )}
          {choosing && !penalty && (
            <div className="flex gap-2 mt-3">
              <Btn className="flex-1" disabled={actor.passesLeft === 0} onClick={() => choose('pass')}>
                Use pass ({actor.passesLeft})
              </Btn>
              <Btn className="flex-1" onClick={() => choose('drink')}>
                Take a shot 🥃
              </Btn>
            </div>
          )}
        </div>

        {/* Sponsor-ad, altijd volledig uitgekeken */}
        {adData && (
          <a href={adData.link} target="_blank" rel="noopener noreferrer sponsored" onClick={handleAdClick} className="block w-full max-w-md rounded-card shadow-card">
            <SponsorCard>
              <div className="relative aspect-[16/10] bg-sponsor-line">
                {adData.image && <img src={adData.image} alt="" className="w-full h-full object-cover" />}
                {adData.discount && <span className="absolute top-3 right-3 bg-rouge text-rouge-ink text-[13px] font-semibold px-2.5 py-1 rounded-full">{adData.discount}</span>}
              </div>
              <div className="p-5">
                <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-sponsor-line text-sponsor-text mb-2">Partner</span>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif text-[26px] font-[550] leading-tight">{adData.title}</h3>
                  <ExternalLink size={18} strokeWidth={1.5} className="text-sponsor-muted mt-1 shrink-0" />
                </div>
                {adData.description && <p className="text-sponsor-muted mt-1">{adData.description}</p>}
              </div>
            </SponsorCard>
          </a>
        )}

        <button onClick={startAdFreeCheckout} className="text-[13px] text-muted underline underline-offset-2">
          No more ads? One-time €1.95
        </button>
      </div>
    </motion.div>
  );
};

export default BonusRoundAd;
