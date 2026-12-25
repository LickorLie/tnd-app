import React, { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, ChevronLeft, Pencil, X } from 'lucide-react';
import { dur, ease } from '../utils/motion';
import { Gender, Into, Player } from '../types';
import { Btn, Sheet } from './ui';

export type NewPlayer = { name: string; gender: Gender; into: Into };
export type PlayerActions = {
  onAdd: (p: NewPlayer) => void;
  onUpdate: (i: number, p: NewPlayer) => void;
  onRemove: (i: number) => void;
};

const GENDERS: [Gender, string][] = [['female', 'Woman'], ['male', 'Man']];
const INTO: [Into, string][] = [['women', 'Women'], ['men', 'Men'], ['both', 'Both']];
const label = <T extends string>(list: [T, string][], v: T) => list.find(([k]) => k === v)?.[1] ?? '';

type Step = 'name' | 'gender' | 'into';
const STEPS: Step[] = ['name', 'gender', 'into'];

/* Eén vraag tegelijk: naam, wie je bent, met wie je dares wilt. Een keuze brengt je meteen verder; de laatste voegt toe. */
const PlayerForm: React.FC<{ players: Player[]; edit: number | null; onDone: () => void; actions: PlayerActions }> = ({ players, edit, onDone, actions }) => {
  const old = edit !== null ? players[edit] : undefined;
  const [step, setStep] = useState<Step>('name');
  const [name, setName] = useState(old?.name ?? '');
  const [gender, setGender] = useState<Gender | null>(old?.gender ?? null);
  const [added, setAdded] = useState('');
  const reduce = useReducedMotion();
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const changedAt = useRef(0);
  const back = useRef(false);
  const clean = name.trim();
  const duplicate = !!clean && players.some((p, i) => i !== edit && p.name.toLowerCase() === clean.toLowerCase());

  const go = (to: Step) => {
    back.current = STEPS.indexOf(to) < STEPS.indexOf(step);
    changedAt.current = Date.now();
    // Meteen tekenen, zodat het toetsenbord op de telefoon open mag bij de naam
    flushSync(() => setStep(to));
    if (to === 'name') input.current?.focus(); else box.current?.focus({ preventScroll: true });
  };
  // Snel dubbel tikken mag niet per ongeluk ook de volgende vraag beantwoorden
  const calm = (fn: () => void) => () => { if (Date.now() - changedAt.current > 300) fn(); };
  const next = (e: React.FormEvent) => { e.preventDefault(); if (clean && !duplicate) go('gender'); };
  const finish = (into: Into) => {
    const p = { name: clean, gender: gender!, into };
    if (edit !== null) { actions.onUpdate(edit, p); onDone(); return; }
    actions.onAdd(p);
    setName(''); setGender(null); setAdded(clean);
    go('name');
  };

  const choice = (text: string, on: boolean, pick: () => void) => (
    <button key={text} type="button" aria-pressed={on} onClick={calm(pick)}
      className={`flex-1 min-w-0 h-16 rounded-card border text-[17px] font-semibold transition duration-[120ms] active:scale-[0.98] active:bg-rouge active:text-rouge-ink ${on ? 'bg-rouge border-rouge text-rouge-ink' : 'bg-paper border-sand-strong text-ink hover:bg-paper-hover'}`}>{text}</button>
  );
  const title = step === 'name' ? (edit !== null ? 'Change the name?' : players.length ? "Who's next?" : "Who's playing? 🤭") : step === 'gender' ? <>{clean} is a…</> : <>{clean} does dares with…</>;

  return (
    <div className="player-form">
      <div className="flex items-center gap-2 mb-3 min-h-[44px]">
        {step !== 'name' && <Btn type="button" variant="ghost" className="-ml-3 shrink-0" aria-label="Previous step" onClick={calm(() => go(step === 'into' ? 'gender' : 'name'))}><ChevronLeft size={24} strokeWidth={1.5} /></Btn>}
        <h2 className="flex-1 min-w-0 font-serif t-display text-[26px] leading-[1.15] break-words" id="player-question">{title}</h2>
        <span className="flex gap-1.5 shrink-0" role="img" aria-label={`Step ${STEPS.indexOf(step) + 1} of 3`}>
          {STEPS.map(k => <span key={k} className={`h-1.5 rounded-full transition-all duration-200 ${k === step ? 'w-5 bg-rouge-display' : 'w-1.5 bg-sand-strong'}`} />)}
        </span>
      </div>
      <motion.div key={step} ref={box} tabIndex={-1} role="group" aria-labelledby="player-question" className="!outline-none min-h-[92px]"
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: back.current ? -28 : 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: reduce ? 0.12 : dur.base, ease: ease.silk }}>
        {step === 'name' && (
          <form onSubmit={next}>
            <div className="flex gap-2">
              <input
                ref={input}
                value={name}
                onChange={e => { setName(e.target.value); setAdded(''); }}
                placeholder="Player name"
                aria-label="Player name"
                autoComplete="off"
                enterKeyHint="next"
                maxLength={20}
                aria-invalid={duplicate}
                className={`flex-1 min-w-0 h-16 px-4 text-[17px] rounded-card bg-paper border placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus ${duplicate ? 'border-2 border-rouge' : 'border-sand-strong'}`}
              />
              <Btn type="submit" variant={clean ? 'primary' : 'secondary'} className="!h-16 !rounded-card shrink-0" disabled={!clean || duplicate}>Next <ArrowRight size={18} strokeWidth={1.75} /></Btn>
            </div>
            {duplicate
              ? <p role="alert" className="flex items-center gap-1 mt-2 text-[13px] text-rouge-text"><AlertCircle size={14} /> This name is already playing.</p>
              : <p role="status" className="mt-2 min-h-[20px] text-[13px] text-muted">{added && `${added} is in ✓`}</p>}
          </form>
        )}
        {step === 'gender' && <div className="flex gap-2">{GENDERS.map(([k, text]) => choice(text, gender === k, () => { setGender(k); go('into'); }))}</div>}
        {step === 'into' && <div className="flex gap-2">{INTO.map(([k, text]) => choice(text, old?.into === k, () => finish(k)))}</div>}
      </motion.div>
      {edit !== null && <button type="button" onClick={onDone} className="min-h-[44px] text-[13px] text-muted underline underline-offset-4 hover:text-ink">Cancel</button>}
    </div>
  );
};

/* Formulier en lijst samen; gebruikt bij het begin en tijdens het spel */
export const PlayerEditor: React.FC<{ players: Player[]; actions: PlayerActions; busy?: string[]; min?: number; stats?: boolean; turn?: string; listClass?: string; children?: React.ReactNode }> = ({ players, actions, busy = [], min = 0, stats, turn, listClass = '', children }) => {
  const [edit, setEdit] = useState<number | null>(null);
  // Nieuwe speler staat onderaan: lijst meeschuiven, zodat je ziet dat het gelukt is
  const list = useRef<HTMLUListElement>(null);
  const count = useRef(players.length);
  useEffect(() => {
    if (players.length > count.current && list.current) list.current.scrollTop = list.current.scrollHeight;
    count.current = players.length;
  }, [players.length]);
  return (
    <>
      <div className="shrink-0"><PlayerForm key={edit ?? 'new'} players={players} edit={edit} onDone={() => setEdit(null)} actions={actions} /></div>
      <ul ref={list} className={`mt-2 border-t border-sand ${listClass}`}>
        {players.map((p, i) => (
          <li key={p.name} className={`flex items-center py-1.5 border-b border-sand ${edit === i ? 'opacity-50' : ''}`}>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{p.name}{p.name === turn && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-rouge-display" role="img" aria-label="has the turn" />}</div>
              <div className="text-[13px] text-muted">{label(GENDERS, p.gender)} · <span className="whitespace-nowrap">dares with {p.into === 'both' ? 'both' : label(INTO, p.into).toLowerCase()}</span>{stats && <span className="whitespace-nowrap"> · Pass {p.passesLeft} · Joker {p.jokersLeft}</span>}</div>
            </div>
            <Btn type="button" variant="ghost" className="shrink-0" aria-label={`Edit ${p.name}`} disabled={busy.includes(p.name)} onClick={() => setEdit(i)}><Pencil size={17} strokeWidth={1.5} /></Btn>
            <Btn type="button" variant="ghost" className="shrink-0" aria-label={`Remove ${p.name}`} disabled={players.length <= min || busy.includes(p.name)} onClick={() => { setEdit(null); actions.onRemove(i); }}><X size={18} strokeWidth={1.5} /></Btn>
          </li>
        ))}
        {children}
      </ul>
    </>
  );
};

/* Tijdens het spel: later binnen, eerder weg */
const PlayersSheet: React.FC<{ open: boolean; onClose: () => void; players: Player[]; turn: string; busy: string[]; actions: PlayerActions }> = ({ open, onClose, players, turn, busy, actions }) => (
  <Sheet open={open} onClose={onClose} title="Players">
    <p className="text-[14px] text-muted mb-3">Someone just walked in? Add them, the game goes on.</p>
    <PlayerEditor players={players} actions={actions} busy={busy} min={2} stats turn={turn} />
    <Btn variant="primary" full className="mt-4" onClick={onClose}>Back to the game</Btn>
  </Sheet>
);

export default PlayersSheet;
