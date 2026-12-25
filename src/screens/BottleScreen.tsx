import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { Users, X } from 'lucide-react';
import { GameLevel, Player } from '../types';
import { BottlePhase, Twist, TWIST_TEXT, pickTarget } from '../utils/bottle';
import { Btn, LevelBar, Sheet, Wordmark } from '../components/ui';
import { dur, ease } from '../utils/motion';

interface Props {
  players: Player[];
  spinner: number;
  target: number | null;
  phase: BottlePhase;
  twist: Twist;
  level: GameLevel;
  loadError: boolean;
  loading: boolean;
  onSpin: () => void;
  onLanded: (target: number) => void;
  onPassOn: (target: number) => void;
  onChoose: (type: 'truth' | 'dare') => void;
  onStop: () => void;
}

const Bottle = () => (
  <svg viewBox="0 0 60 200" className="h-full w-auto" aria-hidden="true">
    <path d="M23 12h14v44c0 16 15 20 15 42v88a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8V98c0-22 15-26 15-42z" fill="#7A0F2E" />
    <path d="M43 78c4 7 4 12 4 20v84" fill="none" stroke="#F6EBDD" strokeOpacity=".35" strokeWidth="2.5" strokeLinecap="round" />
    <rect x="21" y="4" width="18" height="16" rx="3" fill="#E9C46A" />
    <rect x="8" y="112" width="44" height="46" fill="#F6EBDD" />
    <text x="30" y="132" textAnchor="middle" fontSize="11" fontWeight="600" fontFamily="Fraunces, serif" fill="#2B1424">Lick <tspan fontStyle="italic" fill="#C43D5C">or</tspan></text>
    <text x="30" y="147" textAnchor="middle" fontSize="11" fontWeight="600" fontFamily="Fraunces, serif" fill="#2B1424">Lie</text>
  </svg>
);

const BottleScreen: React.FC<Props> = ({ players, spinner, target, phase, twist, level, loadError, loading, onSpin, onLanded, onPassOn, onChoose, onStop }) => {
  const reduce = useReducedMotion();
  const [sheet, setSheet] = useState<null | 'players' | 'stop'>(null);
  const step = 360 / players.length;
  const rotate = useMotionValue((target ?? spinner) * step);
  const [pointed, setPointed] = useState<number | null>(target);
  const running = useRef<{ stop: () => void } | null>(null);
  useEffect(() => () => running.current?.stop(), []);

  const spin = () => {
    if (phase !== 'spin') return;
    const to = pickTarget(players, spinner);
    const from = rotate.get();
    // Niet elke keer precies in het midden van een naam: dat voelt als een echte fles
    const end = to * step + (Math.random() - 0.5) * Math.min(step * 0.45, 24);
    const turns = reduce ? 0 : 4 + Math.floor(Math.random() * 3);
    const goal = from + turns * 360 + ((((end - from) % 360) + 360) % 360);
    let last = -1;
    onSpin();
    running.current = animate(from, goal, {
      duration: reduce ? 0.01 : 3.6,
      ease: [0.12, 0.7, 0.12, 1],
      onUpdate: v => {
        rotate.set(v);
        const now = ((Math.round(v / step) % players.length) + players.length) % players.length;
        if (now !== last) { last = now; setPointed(now); }
      },
      onComplete: () => {
        rotate.set(goal % 360);
        setPointed(to);
        try { navigator.vibrate?.(40); } catch { /* niet ondersteund */ }
        onLanded(to);
      },
    });
  };

  const s = players[spinner];
  const t = target !== null ? players[target] : null;
  const crowded = players.length > 8;
  const lit = phase === 'spin' ? null : phase === 'choose' ? target : pointed;
  const info = twist !== 'none' ? TWIST_TEXT[twist] : null;

  return (
    <div className="flex flex-col h-full px-5 sm:px-6 pt-2 pb-safe mx-auto w-full max-w-2xl bg-sheen">
      <header className="flex items-center justify-between h-14 shrink-0">
        <Btn variant="ghost" aria-label="Stop game" onClick={() => setSheet('stop')}><X size={22} strokeWidth={1.5} /></Btn>
        <Wordmark className="text-[22px]" />
        <Btn variant="ghost" aria-label="Players" onClick={() => setSheet('players')}><Users size={22} strokeWidth={1.5} /></Btn>
      </header>
      <LevelBar level={level} className="shrink-0" />

      <div className="bottle-layout flex-1 min-h-0 flex flex-col">
      <div className="bottle-area flex-1 min-h-0 min-w-0 flex items-center justify-center my-3">
        {/* Dezelfde actie als de knop eronder; daarom niet dubbel voor schermlezers */}
        <div className={`bottle-table ${phase === 'spin' ? 'cursor-pointer' : ''}`} onClick={spin} aria-hidden="true">
          <motion.div className="absolute inset-0 flex items-center justify-center" style={{ rotate }}>
            <div className="h-[56%]"><Bottle /></div>
          </motion.div>
          {players.map((p, i) => {
            const a = (i * step * Math.PI) / 180;
            const on = i === lit;
            return (
              <span key={p.name}
                className={`bottle-seat ${on ? 'is-on' : ''} ${i === spinner && phase === 'spin' ? 'is-spinner' : ''} ${crowded ? 'is-small' : ''}`}
                style={{ left: `${50 + 40 * Math.sin(a)}%`, top: `${50 - 40 * Math.cos(a)}%` }}>
                {p.name}
              </span>
            );
          })}
        </div>
      </div>

      <div className="bottle-controls shrink-0 min-h-[172px] flex flex-col justify-end pb-2" aria-live="polite">
        {(phase === 'spin' || phase === 'spinning') && (
          <>
            <h1 className="font-serif t-display text-[26px] leading-tight text-center break-words mb-1">
              {phase === 'spin' ? `${s.name}, spin the bottle` : 'Who will it be?'}
            </h1>
            <p className="text-muted text-[15px] text-center mb-4">{phase === 'spin' ? 'It picks who gets the next card.' : 'No take-backs.'}</p>
            <Btn variant="primary" full disabled={phase === 'spinning'} onClick={spin}>{phase === 'spin' ? 'Spin 🍾' : 'Spinning…'}</Btn>
          </>
        )}
        {phase === 'choose' && t && (
          <motion.div initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: dur.card, ease: ease.silk }}>
            <h1 className="font-serif t-display text-[30px] leading-tight text-center break-words mb-1">{info ? info.title : `It's ${t.name}`}</h1>
            <p className="text-muted text-[15px] text-center mb-4">{info ? info.text(s.name, t.name) : `Truth or dare, ${t.name}?`}</p>
            {loadError && <p role="alert" className="text-[13px] text-rouge-text text-center mb-2">Couldn't load the cards. Check your connection and try again.</p>}
            {twist === 'passon' ? (
              <div className="flex flex-wrap justify-center gap-2 max-h-[34dvh] overflow-y-auto p-1">
                {players.map((p, i) => i !== target && (
                  <Btn key={p.name} className="min-w-0 max-w-full !h-11 !px-3" onClick={() => onPassOn(i)}><span className="truncate">{p.name}</span></Btn>
                ))}
              </div>
            ) : twist === 'both' ? (
              <Btn variant="primary" full disabled={loading} onClick={() => onChoose('truth')}>{loading ? 'Shuffling the cards…' : 'Show the question'}</Btn>
            ) : (
              <div className="flex gap-2">
                <Btn className="flex-1" disabled={loading} onClick={() => onChoose('truth')}>Truth 🤭</Btn>
                <Btn variant="primary" className="flex-1" disabled={loading} onClick={() => onChoose('dare')}>{loading ? 'Shuffling…' : 'Dare 😈'}</Btn>
              </div>
            )}
          </motion.div>
        )}
      </div>

      </div>

      <Sheet open={sheet === 'players'} onClose={() => setSheet(null)} title="Players">
        <ul className="divide-y divide-sand">
          {players.map((p, i) => (
            <li key={p.name} className="flex items-center gap-3 py-3">
              <span className={`w-2 h-2 rounded-full shrink-0 ${i === spinner ? 'bg-rouge-display' : 'bg-transparent'}`} />
              <span className="flex-1 min-w-0 font-medium break-words">{p.name}</span>
              <span className="text-[13px] text-muted">Pass {p.passesLeft} · Joker {p.jokersLeft}</span>
            </li>
          ))}
        </ul>
        <Btn full className="mt-4" onClick={() => setSheet(null)}>Close</Btn>
      </Sheet>
      <Sheet open={sheet === 'stop'} onClose={() => setSheet(null)} title="Stop game?">
        <p className="text-muted mb-4">The game ends and the levels start over. Your players stay saved.</p>
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => setSheet(null)}>Keep playing</Btn>
          <Btn variant="primary" className="flex-1" onClick={() => { setSheet(null); onStop(); }}>Stop</Btn>
        </div>
      </Sheet>
    </div>
  );
};

export default BottleScreen;
