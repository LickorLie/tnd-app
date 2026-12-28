import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { dur, ease } from '../utils/motion';
import { Flag, X, Users, Timer, Shield, SkipForward, ArrowRight } from 'lucide-react';
import { track } from '../utils/analytics';
import { Deal, countCard, dealFor, propDealFor } from '../utils/deals';
import { GameLevel, Player, Question } from '../types';
import { getValidInteractionPartners } from '../utils/interactionRules';
import PlayersSheet, { PlayerActions } from '../components/PlayersSheet';
import ReportCard from '../components/ReportCard';
import { isSent, reportFor } from '../utils/reports';
import HeatVote, { Heat } from '../components/HeatVote';
import { Btn, Sheet, Wordmark, LEVELS, LEVEL_VAR } from '../components/ui';
import { isXmasActive } from '../utils/xmas';

const XMAS_HAIRLINE = 'repeating-linear-gradient(90deg, #D01A45 0 16px, #1C6B45 16px 32px, #F6EBDD 32px 40px)';

interface Props {
  type: 'truth' | 'dare';
  question: Question;
  players: Player[];
  currentPlayerIndex: number;
  level: GameLevel;
  countdown: number;
  timerStarted: boolean;
  onStartTimer: () => void;
  onNext: () => void;
  onJoker: () => void;
  onPass: () => void;
  onStop: () => void;
  bottlePartner?: Player; // Spin the Bottle: de fles koos met wie
  bothAnswer?: boolean;
  note?: string;
  onRefuse: () => void; // passes en joker op, en deze kaart echt niet willen
  playerActions: PlayerActions;
  heat?: Heat;
}

const GameScreen: React.FC<Props> = ({
  type, question, players, currentPlayerIndex, level, countdown, timerStarted,
  onStartTimer, onNext, onJoker, onPass, onStop, bottlePartner, bothAnswer, note, onRefuse, playerActions, heat,
}) => {
  const current = players[currentPlayerIndex];
  const [sheet, setSheet] = useState<null | 'players' | 'stop' | 'joker' | 'pass' | 'out' | 'report'>(null);

  // Eén partner per kaart kiezen (verandert niet bij elke render)
  const partner = useMemo(() => {
    // Ook truths kunnen [partner] in de tekst hebben, zonder partnerkaart te zijn.
    if (!question.requiresPartner && !/\[partner\]/i.test(question.text)) return null;
    // Past de medespeler van de fles niet bij deze kaart, dan kiezen we gewoon uit iedereen
    const pair = bottlePartner ? getValidInteractionPartners(current, [bottlePartner], question.forPartner) : [];
    const valid = pair.length ? pair : getValidInteractionPartners(current, players, question.forPartner);
    return valid.length ? valid[Math.floor(Math.random() * valid.length)] : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, current.name]);

  const parts = useMemo(() => {
    const name = partner ? partner.name : 'a player of your choice';
    return question.text.split(/\[partner\]/i).flatMap((t, i, arr) =>
      i < arr.length - 1 ? [t, { name }] : [t]
    );
  }, [question, partner]);

  // Subtiele tip bij dares die een voorwerp nodig hebben (blinddoek, toy…), max. 1 per 10 kaarten
  const [prop, setProp] = useState<{ deal: Deal; word: string } | null>(null);
  const [stopPick, setStopPick] = useState<Deal | null>(null);
  useEffect(() => {
    let alive = true;
    countCard();
    setProp(null);
    if (type === 'dare') propDealFor(question.text).then(r => {
      if (!alive || !r) return;
      setProp(r);
      track('sponsor_view', { placement: 'game_prop', sponsor: String(r.deal.brand || r.deal.title) });
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question, current.name]);
  useEffect(() => { if (sheet === 'stop' && !stopPick) dealFor('game').then(setStopPick); }, [sheet, stopPick]);

  const isXmasCard = isXmasActive() && question.seasonalTag === 'xmas';
  const total = question.timer || 30;
  const isDare = type === 'dare';
  // timer 1 in de database betekent: geen timer
  const hasTimer = isDare && total > 1;
  const waiting = hasTimer && (!timerStarted || countdown > 0);
  const outOfOptions = current.passesLeft === 0 && current.jokersLeft === 0;
  const longText = question.text.length > 140;
  const reduce = useReducedMotion();
  const glows = document.documentElement.dataset.theme !== 'silk';
  const step = (d: number) => (reduce ? { duration: 0.12 } : { duration: dur.card, ease: ease.silk, delay: d });

  return (
    <div className="flex flex-col h-full px-5 sm:px-6 pt-2 pb-safe mx-auto w-full max-w-2xl bg-sheen">
      {/* Kopregel */}
      <header className="flex items-center justify-between h-14 shrink-0">
        <Btn variant="ghost" aria-label="Stop game" onClick={() => setSheet('stop')}><X size={22} strokeWidth={1.5} /></Btn>
        <Wordmark className="text-[22px]" />
        <Btn variant="ghost" aria-label="Players" onClick={() => setSheet('players')}><Users size={22} strokeWidth={1.5} /></Btn>
      </header>
      <HeatVote level={level} players={players} heat={heat} className="shrink-0 mb-3" />

      {/* Spelkaart: vult de beschikbare ruimte */}
      <AnimatePresence mode="wait">
        <motion.article
          key={question.text + current.name}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, filter: 'blur(6px)' }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8, transition: { duration: dur.exit } }}
          transition={reduce ? { duration: 0.12 } : { duration: dur.card, ease: ease.silk }}
          className="game-card relative flex-1 min-h-0 bg-paper rounded-card shadow-card p-6 sm:p-10 flex flex-col overflow-hidden"
        >
          {/* Haarlijn in de huidige levelkleur, of een kerstrand voor de tijdelijke xmas-kaarten */}
          <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: isXmasCard ? XMAS_HAIRLINE : LEVEL_VAR[Math.max(0, LEVELS.indexOf(level))] }} />
          {glows && !reduce && (
            <motion.span aria-hidden="true" className="absolute inset-0 rounded-card pointer-events-none shadow-glow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />
          )}
          {isXmasCard && (
            <span aria-hidden="true" className="absolute top-6 right-[60px] text-[22px] opacity-70 pointer-events-none -rotate-6">🎄</span>
          )}
          <motion.div className="flex items-center justify-between" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={step(0)}>
            {isDare ? (
              <span className="font-serif t-display text-[34px] leading-none text-rouge-display">Dare 😈</span>
            ) : (
              <span className="font-serif t-display text-[28px] leading-none px-4 py-1 rounded-full bg-blush text-on-soft">Truth 🤭</span>
            )}
            <span className="flex items-center gap-2 -mr-3">
            {hasTimer && timerStarted && (
              <span className="font-serif t-display text-[30px] leading-none tnum text-rouge-display">{countdown > 0 ? `${Math.floor(countdown / 60)}:${String(countdown % 60).padStart(2, '0')}` : "Time's up"}</span>
            )}
            {question.id && (
              <button type="button" aria-label={isSent(question) ? 'You reported this card' : reportFor(question) ? 'Change your report' : 'Report this card'} disabled={isSent(question)} onClick={() => setSheet('report')} className={`relative z-10 shrink-0 h-11 w-11 inline-flex items-center justify-center rounded-btn text-muted hover:text-ink hover:bg-paper-hover disabled:text-rouge-display ${reportFor(question) ? '!text-rouge-display' : ''}`}>
                <Flag size={18} strokeWidth={1.5} fill={isSent(question) || reportFor(question) ? 'currentColor' : 'none'} />
              </button>
            )}
            </span>
          </motion.div>
          {isXmasCard && (
            <span className="inline-block self-start mt-2 text-[12px] font-semibold px-2.5 py-1 rounded-full bg-[#1C6B45] text-[#F6EBDD]">
              🎄 Christmas Special
            </span>
          )}
          {note && <p className="mt-2 text-[13px] text-muted">{note}</p>}
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={step(0.08)} className={`font-serif t-question my-auto py-4 overflow-y-auto ${longText ? 'text-[20px] sm:text-[24px]' : 'text-[24px] sm:text-[30px]'} leading-[1.3]`}>
            {parts.map((p, i) => (typeof p === 'string' ? <span key={i}>{p}</span> : <span key={i} className="text-rouge-display">{p.name}</span>))}
          </motion.p>
          {prop && (
            <a href={prop.deal.link} target="_blank" rel="noopener noreferrer sponsored"
              onClick={() => track('sponsor_click', { placement: 'game_prop', sponsor: String(prop.deal.brand || prop.deal.title) })}
              className="self-start mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
              <span className="px-1.5 py-px rounded bg-sand text-[11px] font-semibold">Ad</span>
              No {prop.word} at hand? {prop.deal.brand ? `${prop.deal.brand} has one` : 'Get one'}<ArrowRight size={13} />
            </a>
          )}
          {hasTimer && !timerStarted && (
            <div className="game-timer relative self-start flex flex-col items-start gap-1.5">
              {/* Lichtstraal draait rond de knop tot de timer start */}
              <button onClick={onStartTimer} className="beam relative rounded-full p-[2px] overflow-hidden transition active:scale-[0.98]">
                <span aria-hidden="true" className="beam-ray" />
                <span className="relative flex items-center gap-2 h-11 px-4 rounded-full bg-blush text-ink font-semibold text-[15px]">
                  <Timer size={18} strokeWidth={1.5} className="text-rouge-display" /> Start {Math.floor(total / 60)}:{String(total % 60).padStart(2, '0')} timer
                </span>
              </button>
              <span className="game-timer-hint text-[13px] text-muted pl-1">Tap when you're ready 😈</span>
            </div>
          )}
          {hasTimer && timerStarted && (
            <div className="absolute inset-x-0 bottom-0 h-[3px] bg-sand"><div className="h-full bg-rouge-display transition-all duration-1000 ease-linear" style={{ width: `${(countdown / total) * 100}%` }} /></div>
          )}
        </motion.article>
      </AnimatePresence>

      {/* Beurt + acties */}
      <p className="shrink-0 text-[12px] font-bold tracking-[0.12em] uppercase text-muted mt-3 mb-2">
        {bothAnswer && bottlePartner ? `${current.name} & ${bottlePartner.name}, you both answer` : `${current.name}, your turn 🫣`}
      </p>
      <motion.div className="game-actions shrink-0 flex gap-2 pb-2" key={"a" + question.text + current.name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={step(0.16)}>
        <Btn className="flex-1" disabled={current.passesLeft === 0 && !outOfOptions} onClick={() => setSheet(outOfOptions ? 'out' : 'pass')}>
          <SkipForward size={18} strokeWidth={1.5} /> Pass <span className="text-muted font-medium">{current.passesLeft}</span>
        </Btn>
        <Btn className="flex-1" disabled={current.jokersLeft === 0} onClick={() => setSheet('joker')}>
          <Shield size={18} strokeWidth={1.5} /> Joker <span className="text-muted font-medium">{current.jokersLeft}</span>
        </Btn>
        <Btn variant="primary" className="flex-[1.4]" onClick={onNext} disabled={waiting} aria-label={hasTimer && !timerStarted ? 'Start the timer first' : undefined}>
          {hasTimer && timerStarted && countdown > 0 ? <span className="tnum">Done in {countdown}</span> : isDare ? 'Done ✓' : 'Next ›'}
        </Btn>
      </motion.div>

      {/* Panelen */}
      <PlayersSheet open={sheet === 'players'} onClose={() => setSheet(null)} players={players} turn={current.name} busy={[current.name, partner?.name ?? '', bottlePartner?.name ?? '']} actions={playerActions} />

      <ReportCard open={sheet === 'report'} onClose={() => setSheet(null)} question={question} level={level} />

      <Sheet open={sheet === 'stop'} onClose={() => setSheet(null)} title="Stop game?">
        <p className="text-muted mb-4">The game ends and the levels start over. Your players stay saved.</p>
        {stopPick && (
          <a href={stopPick.link} target="_blank" rel="noopener noreferrer sponsored"
            onClick={() => track('sponsor_click', { placement: 'game_end', sponsor: String(stopPick.brand || stopPick.title) })}
            className="flex items-center gap-3 mb-4 p-3 rounded-field bg-paper-hover">
            {stopPick.image && !/logo/i.test(stopPick.image) && <img src={stopPick.image} alt="" className="w-12 h-12 rounded-btn object-cover shrink-0" />}
            <span className="flex-1 min-w-0 text-[14px]"><span className="text-[11px] font-semibold text-muted">Ad · Next time </span><br /><b>{stopPick.title}</b></span>
            <ArrowRight size={16} className="text-muted shrink-0" />
          </a>
        )}
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => setSheet(null)}>Keep playing</Btn>
          <Btn variant="primary" className="flex-1" onClick={() => { setSheet(null); onStop(); }}>Stop</Btn>
        </div>
      </Sheet>

      <Sheet open={sheet === 'pass'} onClose={() => setSheet(null)} title={isXmasActive() ? 'Pass? Santa is watching 🎅' : 'Pass?'}>
        {isXmasActive() ? (
          <p className="text-muted mb-4">Ho ho ho! Santa sees every pass — no is a full answer, but it costs you a shot 🥃 or something else mind-expanding. Naughty list, here we come 😏</p>
        ) : (
          <p className="text-muted mb-4">No is a full answer — but it costs you a shot 🥃 or something else mind-expanding.</p>
        )}
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => setSheet(null)}>Cancel</Btn>
          <Btn variant="primary" className="flex-1" onClick={() => { setSheet(null); onPass(); }}>Use pass</Btn>
        </div>
      </Sheet>

      {/* Bewust klein gehouden: nee zeggen kan altijd, maar het is geen gratis uitweg */}
      <Sheet open={sheet === 'out'} onClose={() => setSheet(null)} title="Nothing left to hide behind 😏">
        <p className="text-muted mb-4">Your passes and joker are gone, so this one is yours.</p>
        <Btn variant="primary" full onClick={() => setSheet(null)}>Back to the card</Btn>
        <button onClick={() => { setSheet(null); onRefuse(); }} className="block w-full min-h-[44px] mt-2 px-2 text-[13px] text-muted underline underline-offset-4 hover:text-ink">
          {isDare ? 'Really not for me: take a shot and answer a truth instead' : 'Really not for me: take a shot and skip it'}
        </button>
      </Sheet>

      <Sheet open={sheet === 'joker'} onClose={() => setSheet(null)} title="Use your joker?">
        <p className="text-muted mb-4">Skip this card, no questions asked. You only have one.</p>
        <div className="flex gap-2">
          <Btn className="flex-1" onClick={() => setSheet(null)}>Cancel</Btn>
          <Btn variant="primary" className="flex-1" onClick={() => { setSheet(null); onJoker(); }}>Use joker</Btn>
        </div>
      </Sheet>
    </div>
  );
};

export default GameScreen;
