import React, { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { Gender, Orientation, Player } from '../types';
import { Btn, Sheet } from './ui';

export type NewPlayer = { name: string; gender: Gender; orientation: Orientation };
export type PlayerActions = {
  onAdd: (p: NewPlayer) => void;
  onUpdate: (i: number, p: NewPlayer) => void;
  onRemove: (i: number) => void;
};

/* Naam typen en op Man of Woman tikken: die tik voegt de speler meteen toe */
export const PlayerAdd: React.FC<{ players: Player[]; onAdd: (p: NewPlayer) => void }> = ({ players, onAdd }) => {
  const [name, setName] = useState('');
  const [hint, setHint] = useState(false);
  const clean = name.trim();
  const duplicate = players.some(p => p.name.toLowerCase() === clean.toLowerCase());
  const input = React.useRef<HTMLInputElement>(null);
  const add = (gender: Gender) => {
    if (!clean) { input.current?.focus(); return; }
    if (duplicate) return;
    onAdd({ name: clean, gender, orientation: 'straight' });
    setName(''); setHint(false);
    input.current?.focus();
  };
  return (
    <form className="space-y-2.5" onSubmit={e => { e.preventDefault(); if (clean && !duplicate) setHint(true); }}>
      <input
        ref={input}
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Player name"
        aria-label="Player name"
        autoComplete="off"
        enterKeyHint="next"
        maxLength={20}
        aria-invalid={duplicate && !!clean}
        className={`w-full h-12 px-3.5 rounded-field bg-paper border placeholder:text-muted outline-none hover:border-muted focus:border-2 focus:border-focus ${duplicate && clean ? 'border-2 border-rouge' : 'border-sand-strong'}`}
      />
      <div className="flex gap-2">
        <Btn type="button" className="flex-1" disabled={duplicate && !!clean} onClick={() => add('female')}>+ Woman</Btn>
        <Btn type="button" className="flex-1" disabled={duplicate && !!clean} onClick={() => add('male')}>+ Man</Btn>
      </div>
      {hint && clean && !duplicate && <p role="status" className="text-[13px] text-rouge-text">Tap Woman or Man to add {clean}.</p>}
      {duplicate && clean && <p role="alert" className="flex items-center gap-1 text-[13px] text-rouge-text"><AlertCircle size={14} /> This name is already playing.</p>}
    </form>
  );
};

const Flip: React.FC<{ label: string; aria: string; onClick: () => void }> = ({ label, aria, onClick }) => (
  <button type="button" aria-label={aria} onClick={onClick}
    className="h-11 px-1 group"><span className="flex items-center h-8 px-2.5 rounded-full border border-sand-strong bg-paper text-[13px] font-medium group-hover:bg-paper-hover group-active:scale-[0.97] transition">{label}</span></button>
);

/* Eén speler: tik op Man/Woman of Straight/Bi om te wisselen */
export const PlayerRow: React.FC<{ player: Player; index: number; actions: PlayerActions; removable?: boolean; turn?: boolean; stats?: boolean }> = ({ player: p, index, actions, removable = true, turn, stats }) => (
  <li className="flex items-center gap-1 py-1.5 border-b border-sand">
    <div className="flex-1 min-w-0">
      <div className="font-medium truncate">{p.name}{turn && <span className="ml-2 inline-block w-2 h-2 rounded-full bg-rouge-display" aria-label="has the turn" />}</div>
      {stats && <div className="text-[13px] text-muted">Pass {p.passesLeft} · Joker {p.jokersLeft}</div>}
    </div>
    <Flip label={p.gender === 'male' ? 'Man' : 'Woman'} aria={`${p.name}: ${p.gender === 'male' ? 'man' : 'woman'}. Tap to change`}
      onClick={() => actions.onUpdate(index, { name: p.name, gender: p.gender === 'male' ? 'female' : 'male', orientation: p.orientation })} />
    <Flip label={p.orientation === 'bisexual' ? 'Bi' : 'Straight'} aria={`${p.name}: ${p.orientation === 'bisexual' ? 'bi' : 'straight'}. Tap to change`}
      onClick={() => actions.onUpdate(index, { name: p.name, gender: p.gender, orientation: p.orientation === 'bisexual' ? 'straight' : 'bisexual' })} />
    <Btn variant="ghost" className="shrink-0" aria-label={`Remove ${p.name}`} disabled={!removable} onClick={() => actions.onRemove(index)}><X size={18} strokeWidth={1.5} /></Btn>
  </li>
);

/* Tijdens het spel: later binnen, eerder weg */
const PlayersSheet: React.FC<{ open: boolean; onClose: () => void; players: Player[]; turn: string; busy: string[]; actions: PlayerActions }> = ({ open, onClose, players, turn, busy, actions }) => (
  <Sheet open={open} onClose={onClose} title="Players">
    <ul className="mb-4 border-t border-sand">
      {players.map((p, i) => (
        <PlayerRow key={p.name} player={p} index={i} actions={actions} turn={p.name === turn} stats removable={players.length > 2 && !busy.includes(p.name)} />
      ))}
    </ul>
    <p className="text-[13px] text-muted mb-2">Someone just walked in? Add them, the game goes on.</p>
    <PlayerAdd players={players} onAdd={actions.onAdd} />
    <Btn variant="primary" full className="mt-3" onClick={onClose}>Back to the game</Btn>
  </Sheet>
);

export default PlayersSheet;
