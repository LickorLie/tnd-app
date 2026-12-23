import React, { useEffect, useMemo, useState } from 'react';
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
  level: GameLevel; // het level waar de speler naartoe levelt
  actor: Player;
  players: Player[];
  onComplete: (penalty: 'none' | 'pass' | 'drink') => void;
}

const DEFAULT_AD_SECONDS = 10;

const BonusRoundAd: React.FC<BonusRoundAdProps> = ({ level, actor, players, onComplete }) => {
  const [adSeconds, setAdSeconds] = useState(DEFAULT_AD_SECONDS);
  const [timeLeft, setTimeLeft] = useState(DEFAULT_AD_SECONDS);
  const [adData, setAdData] = useState<any>(null);
  const [penalty, setPenalty] = useState<'none' | 'pass' | 'drink' | null>(null);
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
    track('bonus_round_shown', { level, has_partner: !!partner });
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
    fetchAdData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!adReady) return;
    setTimeLeft(adSeconds);
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          track('bonus_round_done', { level, penalty: penalty ?? 'none' });
          setTimeout(() => onComplete(penalty ?? 'none'), 400);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adReady, adSeconds]);

  const handleAdClick = () => {
    if (!adData) return;
    track('sponsor_click', { placement: 'bonus_round', sponsor: String(adData.title ?? '') });
    window.open(adData.link, '_blank');
  };

  return (
    <motion.div initial={{ opacity: 1 }} className="fixed inset-0 z-50 flex flex-col bg-cream">
      <div className="h-[3px] bg-sand">
        <motion.div className="h-full bg-rouge-display" initial={{ width: '100%' }} animate={{ width: '0%' }} transition={{ duration: adSeconds, ease: 'linear' }} />
      </div>
      <div className="flex items-center justify-between px-5 h-14">
        <Wordmark className="text-[22px]" />
        <span className="text-[13px] font-semibold text-muted tnum">{timeLeft}s</span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-5 p-5 overflow-y-auto">
        {/* Bonus-ronde kaart: dare die loopt zolang de ad duurt */}
        <div className="w-full max-w-md rounded-card bg-blush p-5 text-center">
          <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full bg-paper text-ink mb-2">
            Bonus round {LEVEL_EMOJI[level]} Level up: {level}
          </span>
          {penalty ? (
            <p className="font-serif text-[20px] leading-snug text-on-soft">
              {penalty === 'pass' ? `${actor.name} gebruikt een pass — geen dare, maar de ad kijk je toch af 😏` : `${actor.name} neemt een shotje in plaats van de dare 🥃`}
            </p>
          ) : (
            <p className="font-serif text-[20px] leading-snug text-on-soft">
              <b>{actor.name}</b>: {dareText}
            </p>
          )}
          {!penalty && !choosing && (
            <button onClick={() => setChoosing(true)} className="mt-3 text-[13px] underline text-muted">
              Liever niet?
            </button>
          )}
          {choosing && !penalty && (
            <div className="flex gap-2 mt-3">
              <Btn className="flex-1" disabled={actor.passesLeft === 0} onClick={() => { setPenalty('pass'); setChoosing(false); }}>
                Gebruik pass ({actor.passesLeft})
              </Btn>
              <Btn className="flex-1" onClick={() => { setPenalty('drink'); setChoosing(false); }}>
                Shotje 🥃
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
          Geen advertenties meer? Betaal nu €1,95
        </button>
      </div>
    </motion.div>
  );
};

export default BonusRoundAd;
