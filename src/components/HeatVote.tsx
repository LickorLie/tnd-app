import React, { useState } from 'react';
import { GameLevel, Player } from '../types';
import { nextLevel, votesNeeded } from '../utils/pace';
import { Btn, Chip, LEVEL_EMOJI, LevelBar, Sheet } from './ui';

export type Heat = { can: boolean; waiting: boolean; onUp: () => void };

/* Levelbalk met de knop om samen sneller omhoog te gaan; meer dan de helft moet voor zijn */
const HeatVote: React.FC<{ level: GameLevel; players: Player[]; heat?: Heat; className?: string }> = ({ level, players, heat, className = '' }) => {
  const [open, setOpen] = useState(false);
  const [votes, setVotes] = useState<string[]>([]);
  const next = nextLevel(level);
  const needed = votesNeeded(players.length);
  const left = needed - votes.length;
  return (
    <div className={`flex items-center justify-between gap-3 min-h-[28px] ${className}`}>
      <LevelBar level={level} />
      {heat?.waiting && <span className="text-[13px] font-semibold text-muted">Hotter after this card</span>}
      {heat?.can && !heat.waiting && (
        <button type="button" onClick={() => { setVotes([]); setOpen(true); }} className="relative shrink-0 h-7 px-2.5 rounded-full border border-sand-strong text-[13px] font-semibold hover:bg-paper-hover after:absolute after:-inset-2">Turn up the heat 🔥</button>
      )}
      {next && (
        <Sheet open={open} onClose={() => setOpen(false)} title="Turn up the heat? 🔥">
          <p className="text-muted mb-4">Want to go to {next} {LEVEL_EMOJI[next]} now? Tap your own name to vote yes. More than half has to agree.</p>
          <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Votes">
            {players.map(p => (
              <Chip key={p.name} active={votes.includes(p.name)} className="!h-11 max-w-full truncate" onClick={() => setVotes(v => (v.includes(p.name) ? v.filter(n => n !== p.name) : [...v, p.name]))}>{p.name}{votes.includes(p.name) ? ' ✓' : ''}</Chip>
            ))}
          </div>
          <Btn variant="primary" full disabled={left > 0} onClick={() => { setOpen(false); heat?.onUp(); }}>{left > 0 ? `${left} more ${left === 1 ? 'vote' : 'votes'} needed` : `Go to ${next} ${LEVEL_EMOJI[next]}`}</Btn>
          <Btn full className="mt-2" onClick={() => setOpen(false)}>Not yet</Btn>
        </Sheet>
      )}
    </div>
  );
};

export default HeatVote;
