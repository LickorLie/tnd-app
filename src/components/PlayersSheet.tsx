import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Pencil, X } from 'lucide-react';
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

function Choice<T extends string>({ legend, options, value, onChange }: { legend: string; options: [T, string][]; value: T | null; onChange: (v: T) => void }) {
  return (
    <fieldset className="flex items-center gap-2 min-w-0">
      <legend className="float-left w-[84px] shrink-0 text-[14px] text-muted">{legend}</legend>
      {options.map(([k, text]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(k)}
          className={`flex-1 min-w-0 h-11 rounded-btn border text-[15px] font-semibold transition duration-[120ms] active:scale-[0.98] ${value === k ? 'bg-rouge border-rouge text-rouge-ink' : 'bg-paper border-sand-strong text-ink hover:bg-paper-hover'}`}>{text}</button>
      ))}
    </fieldset>
  );
}

const EMPTY = { name: '', gender: null as Gender | null, into: null as Into | null };

/* Naam, wie je bent, met wie je dares wilt; pas als alles gekozen is kun je toevoegen */
const PlayerForm: React.FC<{ players: Player[]; edit: number | null; onDone: () => void; actions: PlayerActions }> = ({ players, edit, onDone, actions }) => {
  const start = edit !== null && players[edit] ? { name: players[edit].name, gender: players[edit].gender, into: players[edit].into } : EMPTY;
  const [form, setForm] = useState<{ name: string; gender: Gender | null; into: Into | null }>(start);
  const input = useRef<HTMLInputElement>(null);
  const name = form.name.trim();
  const duplicate = !!name && players.some((p, i) => i !== edit && p.name.toLowerCase() === name.toLowerCase());
  const ready = !!name && !!form.gender && !!form.into && !duplicate;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    const p = { name, gender: form.gender!, into: form.into! };
    if (edit !== null) actions.onUpdate(edit, p); else actions.onAdd(p);
    setForm(EMPTY);
    onDone();
    if (edit === null) input.current?.focus();
  };
  return (
    <form className="space-y-2.5" onSubmit={submit}>
      <input
        ref={input}
        value={form.name}
        onChange={e => setForm({ ...form, name: e.target.value })}
        placeholder="Player name"
        aria-label="Player name"
        autoComplete="off"
        enterKeyHint="done"
        maxLength={20}
        aria-invalid={duplicate}
        className={`w-full h-12 px-3.5 rounded-field bg-paper border placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus ${duplicate ? 'border-2 border-rouge' : 'border-sand-strong'}`}
      />
      <Choice legend="I am" options={GENDERS} value={form.gender} onChange={gender => setForm({ ...form, gender })} />
      <Choice legend="Dares with" options={INTO} value={form.into} onChange={into => setForm({ ...form, into })} />
      {duplicate && <p role="alert" className="flex items-center gap-1 text-[13px] text-rouge-text"><AlertCircle size={14} /> This name is already playing.</p>}
      <div className="flex gap-2">
        {edit !== null && <Btn type="button" onClick={onDone}>Cancel</Btn>}
        <Btn type="submit" full disabled={!ready}>{edit !== null ? 'Save player' : '+ Add player'}</Btn>
      </div>
    </form>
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
      <ul ref={list} className={`mt-4 border-t border-sand ${listClass}`}>
        {players.map((p, i) => (
          <li key={p.name} className={`flex items-center py-1.5 border-b border-sand ${edit === i ? 'opacity-50' : ''}`}>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{p.name}{p.name === turn && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-rouge-display" role="img" aria-label="has the turn" />}</div>
              <div className="text-[13px] text-muted">{label(GENDERS, p.gender)} · dares with {p.into === 'both' ? 'both' : label(INTO, p.into).toLowerCase()}{stats && <span className="whitespace-nowrap"> · Pass {p.passesLeft} · Joker {p.jokersLeft}</span>}</div>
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
