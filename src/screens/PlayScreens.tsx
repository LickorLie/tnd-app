import React from 'react';
import { ChevronLeft, Share2 } from 'lucide-react';
import { GameTheme, Player } from '../types';
import { Btn, Wordmark } from '../components/ui';
import Bottle from '../components/Bottle';
import { PlayerActions, PlayerEditor } from '../components/PlayersSheet';
import { isXmasActive } from '../utils/xmas';
import { GameMode } from '../utils/bottle';

/* ---------- 1. Start: kies een editie ---------- */

const EDITIONS: { id: GameTheme; name: string; emoji: string; sub: string }[] = [
  { id: '🍍', name: 'Spicy', emoji: '🍆', sub: 'For open-minded players' },
  { id: 'lovers', name: 'Lovers', emoji: '👅', sub: 'For couples' },
  { id: 'friends', name: 'Friends', emoji: '🦄', sub: 'For adventurous friends' },
];

export const EditionPicker: React.FC<{ onPick: (t: GameTheme) => void; onShare: () => void; mode: GameMode; onMode: (m: GameMode) => void }> = ({ onPick, onShare, mode, onMode }) => (
  <div className="h-full overflow-y-auto bg-sheen bg-no-repeat">
    <div className="mx-auto w-full max-w-xl px-5 sm:px-6 pt-4 pb-6 flex flex-col min-h-full">
      <div className="flex justify-between items-center text-muted text-sm">
        <span className="font-semibold text-sm">18+</span>
        <Btn variant="ghost" aria-label="Share" onClick={onShare}><Share2 size={20} strokeWidth={1.5} /></Btn>
      </div>
      <div className="home-title mt-[3vh] mb-6">
        <h1 className="font-serif font-medium text-[48px] sm:text-[60px] leading-none relative">
          {isXmasActive() && <span aria-hidden="true" className="absolute -top-3 -left-2 text-[0.4em] -rotate-[20deg]">🎅</span>}
          Lick <i className="wm-or text-rouge-display">or</i><br className="home-break" /> Lie
        </h1>
        <p className="text-muted mt-3 text-[15px]">
          {mode === 'bottle' ? 'Spin the bottle, for grown-ups.' : isXmasActive() ? 'Truth or dare, Christmas edition 🎄' : 'Truth or dare, for grown-ups.'}
        </p>
      </div>
      <h2 id="pick-game" className="font-semibold text-[15px] mb-2.5">1. Pick your game</h2>
      <div className="grid grid-cols-2 gap-3 mb-6" role="group" aria-labelledby="pick-game">
        {([['cards', 'Truth or dare', 'Draw a card in turns'], ['bottle', 'Spin the bottle', 'The bottle picks who']] as const).map(([id, label, sub]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => onMode(id)} className={`game-tile ${mode === id ? 'is-on' : ''}`}>
            <span className={`game-tile-art ${id === 'bottle' ? 'is-table' : ''}`} aria-hidden="true">
              {id === 'bottle' ? <span className="h-[84%] rotate-[62deg]"><Bottle /></span> : <><i className="mini-card -rotate-[10deg]">T</i><i className="mini-card is-dare rotate-[8deg]">D</i></>}
            </span>
            <span className="block font-semibold text-[15px] leading-tight">{label}</span>
            <span className="block text-muted text-[13px] leading-snug mt-0.5">{sub}</span>
          </button>
        ))}
      </div>
      <h2 className="font-semibold text-[15px] mb-2.5">2. Who are you playing with?</h2>
      <div className="space-y-2.5">
        {EDITIONS.map(e => (
          <button
            key={e.id}
            onClick={() => onPick(e.id)}
            className="w-full text-left bg-paper border border-sand rounded-card px-5 py-3 hover:bg-paper-hover hover:border-sand-strong active:scale-[0.99] transition duration-[120ms]"
          >
            <span className="block font-serif text-[24px] t-display leading-tight">{e.name} {e.emoji}</span>
            <span className="text-muted text-[15px]">{e.sub}</span>
          </button>
        ))}
      </div>
    </div>
  </div>
);

/* ---------- 2. Spelers ---------- */

export const PlayerSetup: React.FC<{
  players: Player[];
  actions: PlayerActions;
  onRemoveAll: () => void;
  onBack: () => void;
  onStart: () => void;
}> = ({ players, actions, onRemoveAll, onBack, onStart }) => (
  <div className="setup-layout flex flex-col h-full mx-auto w-full max-w-xl px-5 sm:px-6 pt-2">
    <header className="flex items-center justify-between h-14 shrink-0">
      <Btn variant="ghost" aria-label="Back" onClick={onBack}><ChevronLeft size={24} strokeWidth={1.5} /></Btn>
      <Wordmark className="text-[22px]" />
      <span className="w-11" />
    </header>
    <h1 className="sr-only">Players</h1>
    {/* Alleen de lijst scrollt */}
    <PlayerEditor players={players} actions={actions} listClass="flex-1 min-h-[72px] overflow-y-auto">
      {players.length === 0 && <li className="py-6 text-center text-muted text-[15px]">Partner dares only happen when it fits both players.</li>}
      {players.length > 1 && (
        <li className="py-3"><button onClick={onRemoveAll} className="text-[13px] text-muted underline underline-offset-4 hover:text-ink">Remove all players</button></li>
      )}
    </PlayerEditor>

    <div className="setup-start shrink-0 py-3">
      <Btn variant="primary" full disabled={players.length < 2} onClick={onStart}>
        {players.length < 2 ? `Add ${2 - players.length} more player${players.length === 1 ? '' : 's'}` : 'Start game'}
      </Btn>
    </div>
  </div>
);
