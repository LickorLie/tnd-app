import React, { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { Users, X } from 'lucide-react';
import { GameLevel, Player } from '../types';
import { BottlePhase, Twist, TWIST_TEXT, pickTarget } from '../utils/bottle';
import Bottle from '../components/Bottle';
import PlayersSheet, { PlayerActions } from '../components/PlayersSheet';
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
  playerActions: PlayerActions;
}

const BottleScreen: React.FC<Props> = ({ players, spinner, target, phase, twist, level, loadError, loading, onSpin, onLanded, onPassOn, onChoose, onStop, playerActions }) => {
  const reduce = useReducedMotion();
  const [sheet, setSheet] = useState<null | 'players' | 'stop'>(null);
  const step = 360 / players.length;
  const rotate = useMotionValue((target ?? spinner) * step);
  const [pointed, setPointed] = useState<number | null>(target);
  const running = useRef<{ stop: () => void } | null>(null);
  useEffect(() => () => running.current?.stop(), []);
  // Komt er iemand bij of gaat er iemand weg, dan verschuiven de plekken: fles weer netjes richten
  useEffect(() => { if (phase !== 'spinning') rotate.set((target ?? spinner) * step);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [players.length]);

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
        <Btn variant="ghost" aria-label="Players" disabled={phase === 'spinning'} onClick={() => setSheet('players')}><Users size={22} strokeWidth={1.5} /></Btn>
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

      <PlayersSheet open={sheet === 'players'} onClose={() => setSheet(null)} players={players} turn={s.name} busy={t ? [s.name, t.name] : [s.name]} actions={playerActions} />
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
